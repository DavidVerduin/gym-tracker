import { deflateSync } from 'node:zlib';
import { expect, type Page, type Request } from '@playwright/test';
import { legsOf } from '@shared/src/cardio.js';
import { encodeRoute, summary } from '@shared/src/route.js';
import { run, serveShared } from './account';

/** Los servicios de mapas, imitados: las pruebas no los usan nunca. */
export const STREET = 'https://tiles.openfreemap.org', AERIAL = 'https://www.ign.es', HEIGHTS = 'https://s3.amazonaws.com';

/* Una pieza del mapa de calle, en el formato de verdad (Mapbox Vector Tile): una manzana, un parque, agua, dos avenidas, un camino y el nombre de un barrio. */
const varint = (n: number): number[] => { const out: number[] = []; while (n > 127) { out.push((n & 127) | 128); n = Math.floor(n / 128); } return [...out, n]; };
const field = (id: number, body: number[]) => [...varint((id << 3) | 2), ...varint(body.length), ...body], num = (id: number, n: number) => [...varint(id << 3), ...varint(n)], text = (s: string) => [...Buffer.from(s, 'utf8')];
const zig = (n: number) => (n < 0 ? -2 * n - 1 : 2 * n);
type Kind = 1 | 2 | 3;
/** @param points en 4096 partes del lado de la pieza */
function shape(kind: Kind, points: [number, number][]) { let x = 0, y = 0; const out: number[] = []; points.forEach(([a, b], i) => { if (i < 2) out.push(...varint(i ? ((points.length - 1) << 3) | 2 : 9)); out.push(...varint(zig(a - x)), ...varint(zig(b - y))); x = a; y = b; }); if (kind === 3) out.push(15); return out; }
function layer(name: string, features: { kind: Kind; at: [number, number][]; tags: Record<string, string | number> }[]) {
  const keys: string[] = [], values: (string | number)[] = [], tag = (k: string, v: string | number) => { if (!keys.includes(k)) keys.push(k); if (!values.includes(v)) values.push(v); return [...varint(keys.indexOf(k)), ...varint(values.indexOf(v))]; };
  const body = features.flatMap((f) => field(2, [...field(2, Object.entries(f.tags).flatMap(([k, v]) => tag(k, v))), ...num(3, f.kind), ...field(4, shape(f.kind, f.at))]));
  return field(3, [...field(1, text(name)), ...body, ...keys.flatMap((k) => field(3, text(k))), ...values.flatMap((v) => field(4, typeof v === 'string' ? field(1, text(v)) : num(5, v))), ...num(5, 4096), ...num(15, 2)]);
}
const box = (x: number, y: number, w: number, h: number): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export const streetTile = Buffer.from([
  ...layer('landuse', [{ kind: 3, at: box(200, 200, 1500, 1500), tags: { class: 'park' } }]), ...layer('water', [{ kind: 3, at: box(600, 600, 500, 400), tags: { class: 'lake' } }]),
  ...layer('building', [{ kind: 3, at: box(2300, 400, 500, 900), tags: { render_height: 30 } }, { kind: 3, at: box(2500, 2500, 900, 600), tags: { render_height: 60 } }]),
  ...layer('transportation', [{ kind: 2, at: [[0, 2048], [4096, 2048]], tags: { class: 'primary' } }, { kind: 2, at: [[0, 3700], [4096, 3700]], tags: { class: 'primary' } }, { kind: 2, at: [[2048, 0], [2048, 4096]], tags: { class: 'minor' } }, { kind: 2, at: [[200, 1700], [1700, 200]], tags: { class: 'path' } }]),
  ...layer('transportation_name', [{ kind: 2, at: [[0, 2048], [4096, 2048]], tags: { class: 'primary', name: 'Avenida de Prueba' } }]), ...layer('place', [{ kind: 1, at: [[1000, 1900]], tags: { class: 'suburb', name: 'Barrio Inventado' } }]),
]);
const crc = (b: Buffer) => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
/** Una imagen de un solo color. */
export function png(r: number, g: number, b: number, side = 256) {
  const part = (name: string, body: Buffer) => { const h = Buffer.alloc(8), t = Buffer.alloc(4), n = Buffer.concat([Buffer.from(name), body]); h.writeUInt32BE(body.length); t.writeUInt32BE(crc(n)); return Buffer.concat([h.subarray(0, 4), n, t]); };
  const head = Buffer.alloc(13); head.writeUInt32BE(side, 0); head.writeUInt32BE(side, 4); head[8] = 8; head[9] = 2; const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(side * 3, Buffer.from([r, g, b]))]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(Buffer.concat(Array.from({ length: side }, () => row)))), part('IEND', Buffer.alloc(0))]);
}
/** Altura en metros, como la pinta el mapa de alturas. */
export const heightPng = (m: number) => { const v = m + 32768; return png(Math.floor(v / 256), Math.floor(v % 256), Math.floor((v % 1) * 256)); };

/** Pone los mapas inventados y apunta todo lo que se pide fuera. Con `net.on = false` no hay red para ellos. */
export async function maps(page: Page, height: (z: number, x: number, y: number) => number = () => 660) {
  const net = { on: true, asked: [] as Request[], slow: 0 }, head = { 'Access-Control-Allow-Origin': '*' };
  await page.route((u) => u.hostname !== 'localhost', async (r) => {
    net.asked.push(r.request()); if (!net.on) return r.abort('internetdisconnected'); if (net.slow) await new Promise((ok) => setTimeout(ok, net.slow)); const u = new URL(r.request().url());
    if (u.origin === STREET && u.pathname === '/planet') return r.fulfill({ headers: head, json: { tiles: [`${STREET}/planet/20990101_000000_pt/{z}/{x}/{y}.pbf`] } });
    if (u.origin === STREET && /^\/planet\/20990101_000000_pt\/\d+\/\d+\/\d+\.pbf$/.test(u.pathname)) return r.fulfill({ headers: head, contentType: 'application/vnd.mapbox-vector-tile', body: streetTile });
    if (u.origin === AERIAL && u.searchParams.get('Request') === 'GetTile') return r.fulfill({ headers: head, contentType: 'image/png', body: png(70, 88, 62) });
    const h = u.origin === HEIGHTS && /^\/elevation-tiles-prod\/terrarium\/(\d+)\/(\d+)\/(\d+)\.png$/.exec(u.pathname); if (h) return r.fulfill({ headers: head, contentType: 'image/png', body: heightPng(height(+h[1], +h[2], +h[3])) });
    return r.fulfill({ status: 404, headers: head, body: '' });
  });
  return net;
}

export interface P { t: number; lat: number; lon: number; d: number; alt: number; via: '' | 'gap' | 'cut' }
/** Una vuelta inventada en un parque público. @param metres lo que mide @param speed metros por segundo */
export function lap({ metres = 3000, speed = 3, alt = (d: number) => 660 + 12 * Math.sin(d / 300), step = 10 } = {}): ReturnType<typeof trip> {
  const r = metres / 2 / Math.PI, spots: P[] = []; for (let d = 0; d <= metres; d += step) { const a = (d / metres) * 2 * Math.PI; spots.push({ t: d / speed, lat: 40.4153 + ((r * Math.sin(a)) / 111_195), lon: -3.6835 + (r * Math.cos(a)) / (111_195 * Math.cos((40.4153 * Math.PI) / 180)), d, alt: alt(d), via: d ? '' : 'cut' }); }
  return { source: 'baro', secs: metres / speed, spots };
}
/** Otra vuelta inventada, en la que cada kilómetro va a su ritmo. @param pace segundos de cada kilómetro; el último puede quedarse a medias @param alt altura a tantos metros de la salida */
export function trip({ pace = [300, 330, 270, 300], metres = pace.length * 1000, alt = (_: number) => 660, source = 'baro' as 'baro' | 'gps' | 'map' | 'none', step = 10 } = {}) {
  const r = Math.max(420, metres / 2 / Math.PI), spots: P[] = []; let t = 0; for (let d = 0; d <= metres; d += step) { const a = d / r; spots.push({ t, lat: 40.4153 + (r * Math.sin(a)) / 111_195, lon: -3.6835 + (r * Math.cos(a)) / (111_195 * Math.cos((40.4153 * Math.PI) / 180)), d, alt: alt(d), via: d ? '' : 'cut' }); t += (step * pace[Math.min(pace.length - 1, Math.floor(d / 1000))]) / 1000; }
  return { source, secs: spots.at(-1)!.t, spots };
}
/** Deja una ruta en el dispositivo, como si se hubiera grabado: el recorrido y, en su sesión, lo apuntado. La página tiene que estar abierta. @param o.end nulo si la sesión sigue en marcha */
export async function keepRoute(page: Page, id: string, r: ReturnType<typeof trip>, o: { exercise?: string; start?: number; end?: number | null; sent?: boolean; legs?: string } = {}) {
  await page.evaluate(async ([id, text, sent]) => { const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }), o = indexedDB.open('gym-rutas', 1); o.onupgradeneeded = () => o.result.createObjectStore('routes', { keyPath: 'id' }); const db = await req(o); await req(db.transaction('routes', 'readwrite').objectStore('routes').put({ id, text, sent, at: Date.now() })); db.close(); }, [id, encodeRoute(r), o.sent ?? false] as const);
  const start = o.start ?? Date.now() - 3_600_000, legs = o.legs ?? legsOf(summary(r)), end = o.end === undefined ? start + Math.round(r.secs * 1000) : o.end; await serveShared(page);
  await run(page, [{ do: 'set', entity: 'session', id: `${id}-s`, fields: { name: 'Correr fuera', start, ...(end ? { end } : {}) } }, { do: 'set', entity: 'item', id: `${id}-i`, fields: { session: `${id}-s`, exercise: o.exercise ?? 'c-running-outdoor', order: 0, plan: legs } }, { do: 'set', entity: 'set', id, fields: { item: `${id}-i`, slot: 0, at: start, legs } }]);
}
export const map = (page: Page) => page.locator('route-map');
/** El mapa ha terminado de dibujar lo que tiene. */
export const drawn = (page: Page) => expect(map(page)).toHaveAttribute('data-ready', 'true', { timeout: 20_000 });
/** Dónde mira: latitud, longitud, acercamiento e inclinación. */
export const looking = async (page: Page) => { const [lat, lon, zoom, pitch] = (await map(page).getAttribute('data-at'))!.split(',').map(Number); return { lat, lon, zoom, pitch }; };
/** Cuántos puntos del mapa son de un color parecido, y su centro en partes del ancho y del alto. */
export async function count(page: Page, color: [number, number, number], margin = 40) {
  const b64 = (await map(page).screenshot()).toString('base64');
  return page.evaluate(async ([b64, c, m]) => { const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d')!; g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, k.width, k.height).data; let n = 0, x = 0, y = 0;
    for (let p = 0; p < d.length; p += 4) if (Math.abs(d[p] - c[0]) + Math.abs(d[p + 1] - c[1]) + Math.abs(d[p + 2] - c[2]) < m) { n++; x += (p / 4) % k.width; y += Math.floor(p / 4 / k.width); } return { n, x: x / n / k.width, y: y / n / k.height, all: k.width * k.height }; }, [b64, color, margin] as const);
}
export const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
