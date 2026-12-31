import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import fc from 'fast-check';
import { at, climbs, decodeRoute, encodeRoute, feed, MAX_ROUTE, metres, profile, readLine, relief, RISE, sourceOf, speedAt, splits, summary, tones, TONES, tracker, withHeights } from '../src/route.js';
import { noisy, place, SHAPES } from './rutas.js';

/** @typedef {import('../src/route.js').Fix} Fix */
/** @typedef {import('../src/route.js').Route} Route */
const RUNS = { numRuns: Number(process.env.FC_RUNS ?? 300) };
/** @param {Iterable<Fix>} fixes @param {string} [kind] */
function run(fixes, kind = 'outdoor') { const t = tracker(kind); let last = 0; for (const f of fixes) { t.push(f); last = f.t; } return t.finish(last); }
const length = (/** @type {Route} */ r) => r.spots.at(-1)?.d ?? 0;
const near = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ by, /** @type {string} */ what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} en vez de ${b} ± ${by}`);
/** Una ruta ya corregida, al azar. */
const anyRoute = fc.record({
  source: /** @type {fc.Arbitrary<import('../src/route.js').Source>} */ (fc.constantFrom('baro', 'gps', 'map', 'none')), rest: fc.integer({ min: 0, max: 600 }), lat: fc.double({ min: -80, max: 80, noNaN: true }), lon: fc.double({ min: -179, max: 179, noNaN: true }),
  steps: fc.array(fc.record({ dt: fc.integer({ min: 5, max: 400 }), dy: fc.integer({ min: -90, max: 90 }), dx: fc.integer({ min: -90, max: 90 }), da: fc.integer({ min: -40, max: 40 }), via: fc.constantFrom('', '', '', '', 'gap', 'cut') }), { minLength: 1, maxLength: 900 }),
}).map(({ source, rest, lat, lon, steps }) => {
  let t = 0, d = 0, y = lat, x = lon, alt = 600; /** @type {import('../src/route.js').Spot[]} */ const spots = [{ t, lat, lon, d, alt, via: 'cut' }];
  for (const s of steps) { const from = { lat: y, lon: x }; y += s.dy / 1e6; x += s.dx / 1e6; t += s.dt / 10; alt += s.da / 10; if (s.via !== 'cut') d += metres(from, { lat: y, lon: x }); spots.push({ t, lat: y, lon: x, d, alt, via: /** @type {import('../src/route.js').Via} */ (s.via) }); }
  return /** @type {Route} */ ({ source, secs: t + rest / 10, spots });
});

test('T32-C1 · una ruta de longitud conocida sale con menos de un 2 % de error, con 5 m de error en cada punto', () => {
  // Andando, corriendo deprisa y despacio. En bici, las formas que se hacen en bici.
  for (const [name, speeds] of /** @type {[keyof typeof SHAPES, number[]][]} */ ([['recta', [1.3, 2.5, 3, 4, 8]], ['curva', [1.3, 2.5, 3, 4, 8]], ['idaYVuelta', [1.3, 3, 4, 8]], ['pista', [1.3, 3, 4]], ['calles', [1.3, 3]]])) for (const v of speeds) for (let seed = 1; seed <= 12; seed++) {
    const total = 4000, r = run(noisy(name, { v, total, seed }), v > 6 ? 'cycling' : 'outdoor'); near(length(r) / total, 1, 0.02, `${name} a ${v} m/s, azar ${seed}`);
  }
  // Sin error no hay nada que corregir, y con más error del que se admite tampoco se dispara.
  near(length(run(noisy('recta', { v: 3, total: 4000, seed: 1, error: 0 }))), 4000, 12, 'sin error'); near(length(run(noisy('recta', { v: 3, total: 4000, seed: 1, error: 12 }))) / 4000, 1, 0.08, 'con 12 m de error');
  near(metres({ lat: 40, lon: -3 }, { lat: 41, lon: -3 }), 111_195, 1, 'un grado hacia el norte'); near(metres({ lat: 0, lon: 179.999 }, { lat: 0, lon: -179.999 }), 222.4, 0.1, 'al otro lado del mapa');
});

test('T32-C2 · diez minutos parado no suman más de 10 m', () => {
  for (const slow of [0, 60]) for (let seed = 1; seed <= 60; seed++) {
    const r = run(noisy('parado', { v: 0, secs: 600, seed, slow, doppler: true })); assert.ok(length(r) <= 10, `${length(r)} m con el azar ${seed}`); assert.equal(r.secs, 600);
  }
  // Un semáforo en mitad de una recta no añade ni quita.
  for (let seed = 1; seed <= 20; seed++) near(length(run(noisy('recta', { v: 3, total: 3000, seed, stopAt: 1500, stop: 120, doppler: true }))) / 3000, 1, 0.02, `con una parada, azar ${seed}`);
});

test('T32-C3 · un punto imposible no cuenta, y un hueco sin señal se une en línea recta y queda marcado', () => {
  const clean = [...noisy('recta', { v: 3, total: 3000, seed: 3 })], base = length(run(clean));
  const with_ = (/** @type {number} */ i, .../** @type {Partial<Fix>[]} */ odd) => [...clean.slice(0, i), ...odd.map((o, k) => ({ ...clean[i], t: clean[i].t - 0.9 + k * 0.1, ...o })), ...clean.slice(i)];
  /** @type {[string, Partial<Fix>[]][]} */ const cases = [['un salto', [place(900, 5000)]], ['tres saltos', [place(900, 5000), place(900, 5001), place(900, 5002)]], ['uno impreciso', [{ ...place(1500, 60), acc: 80 }]], ['sin precisión', [{ ...place(1500, 60), acc: 0 }]], ['sin coordenadas', [{ lat: NaN }]], ['fuera del mundo', [{ lat: 120 }]], ['repetido', [{ t: clean[500].t - 1 }]], ['desordenado', [{ ...place(0, 0), t: 4 }]]];
  for (const [name, odd] of cases) near(length(run(with_(500, ...odd))), base, 3, name);
  // Un túnel de 600 m: se da por andado en línea recta, y se sabe cuál es.
  const hole = run(clean.filter((p) => p.t < 400 || p.t > 600)); near(length(hole) / 3000, 1, 0.02, 'con un túnel'); const gaps = hole.spots.filter((s) => s.via === 'gap'); assert.equal(gaps.length, 1); near(gaps[0].t, 601, 1, 'fin del túnel');
  // Si el punto malo era el primero, se sigue desde el sitio bueno sin contar el salto.
  const lost = run([...[0, 1, 2].map((t) => ({ t, ...place(0, 9000), acc: 5 })), ...clean.map((p) => ({ ...p, t: p.t + 3 }))]); near(length(lost), base, 20, 'mal sitio al empezar'); assert.ok(lost.spots.filter((s) => s.via === 'cut').length === 2);
  assert.deepEqual(run([]), { source: 'none', secs: 0, spots: [] }); assert.equal(length(run(clean.slice(0, 1))), 0);
});

test('T32-C4 · los parciales suman justo el total, y el último kilómetro incompleto se distingue', () => {
  fc.assert(fc.property(anyRoute, (r) => {
    const l = splits(r), s = summary(r), end = length(r); if (!end) { assert.deepEqual(l, []); return; }
    near(l.reduce((a, x) => a + x.dist, 0), end, 1e-6, 'metros'); near(l.reduce((a, x) => a + x.secs, 0), r.secs, 1e-6, 'segundos');
    assert.equal(l.reduce((a, x) => a + x.up, 0), s.up); assert.equal(l.reduce((a, x) => a + x.down, 0), s.down); assert.equal(l.length, Math.ceil(end / 1000 - 1e-9) || 1);
    l.forEach((x, i) => { near(x.from, i * 1000, 1e-6, 'empieza'); assert.ok(x.secs >= 0 && x.up >= 0 && x.down >= 0); if (i < l.length - 1) assert.ok(x.whole); });
  }), RUNS);
  const steady = run(noisy('recta', { v: 4, total: 3500, seed: 5, error: 0 })), l = splits(steady); assert.deepEqual(l.map((x) => x.whole), [true, true, true, false]); for (const x of l.slice(0, 3)) near(x.secs, 250, 2, 'un kilómetro a 4 m/s'); near(l[3].dist, 500, 12, 'lo que queda');
  const s = summary(steady); near(s.speed, 14_400, 60, 'velocidad media'); near(speedAt(steady, 1700), 14_400, 300, 'velocidad en un punto'); near(at(steady, 1700).t, 425, 3, 'cuándo'); assert.equal(speedAt({ source: 'none', secs: 0, spots: [] }, 0), 0); assert.deepEqual(summary({ source: 'none', secs: 9, spots: [] }), { dist: 0, secs: 9, speed: 0, up: 0, down: 0 });
});

test('T32-C5 · en pausa no cuentan ni el tiempo ni lo que se ande', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const t = tracker('outdoor'), all = [...noisy('recta', { v: 3, total: 3000, seed })]; let off = 0, n = 0;
    // Dos pausas: en cada una se andan 300 m. El cronómetro, del que sale `t`, no corre.
    for (const p of all) { const m = p.t * 3; if ((m >= 900 && m < 1200) || (m >= 2100 && m < 2400)) { if (!off || n === 1) { t.pause(); n++; } off++; continue; } n = 0; t.push({ ...p, t: p.t - off }); }
    const r = t.finish(1000 - off); near(length(r) / 2400, 1, 0.025, `azar ${seed}`); near(r.secs, 800, 1, 'tiempo'); assert.equal(r.spots.filter((s) => s.via === 'cut').length, 3); assert.equal(r.spots.filter((s) => s.via === 'gap').length, 0);
  }
  const t = tracker('outdoor'); t.pause(); t.pause(); assert.equal(t.dist, 0); assert.equal(t.speed(5), 0);
});

test('T32-C6 · en llano la subida es 0, y una cuesta de 40 m da 40 m, con barómetro y sin él', () => {
  /** @type {[string, (s: number) => number, number, number][]} */ const hills = [['llano', () => 650, 0, 0], ['una cuesta', (s) => 650 + 40 * Math.min(1, Math.max(0, (s - 1000) / 800)), 40, 0], ['subir y bajar', (s) => 650 + 40 * Math.max(0, 1 - Math.abs(s - 2000) / 900), 40, 40], ['tres cuestas', (s) => 650 + 20 * (1 - Math.cos((s / 4000) * 6 * Math.PI)), 120, 120]];
  for (const [name, alt, up, down] of hills) for (const source of ['baro', 'gps']) for (let seed = 1; seed <= 12; seed++) {
    const r = run(noisy('recta', { v: 3, total: 4000, seed, alt, baro: source === 'baro' })), s = summary(r), what = `${name}, ${source}, azar ${seed}`; assert.equal(r.source, source);
    near(s.up, up, up * 0.1, `subida: ${what}`); near(s.down, down, down * 0.1, `bajada: ${what}`); near(at(r, 100).alt, alt(100), 4, `altura: ${what}`);
  }
  // En marcha y al final salen las mismas cuentas.
  const t = tracker('outdoor'); for (const p of noisy('recta', { v: 3, total: 4000, seed: 2, alt: hills[3][1], baro: true })) t.push(p); const up = t.up, down = t.down, r = t.finish(1334), c = climbs(r); near(c.up.at(-1) ?? 0, up, 1.5, 'subida en marcha'); near(c.down.at(-1) ?? 0, down, 1.5, 'bajada en marcha');
  const none = run([...noisy('recta', { v: 3, total: 1000, seed: 2 })].map((p) => ({ ...p, alt: null }))); assert.equal(none.source, 'none'); assert.equal(summary(none).up, 0); assert.equal(RISE.none, Infinity);
  const z = relief(10); for (const a of [5, 9, 5, 20, 12, 18, 3]) z.push(a); assert.deepEqual([z.up, z.down], [15, 17]); const y = relief(10); for (const a of [30, 10, 15, 5, 40]) y.push(a); assert.deepEqual([y.up, y.down], [35, 25]);
});

test('T32-C7 · el ritmo de ahora refleja un cambio en 15 segundos, y a ritmo constante no baila más de 15 s/km', () => {
  const pace = (/** @type {number} */ v) => 1000 / v;
  for (let seed = 1; seed <= 30; seed++) {
    const t = tracker('outdoor'); let when = NaN;
    for (const p of noisy('recta', { v: 3, total: 2400, seed, doppler: true, change: { at: 1200, v: 4 } })) {
      t.push(p); const now = t.speed(p.t); if (p.t > 20 && p.t < 400) near(pace(now), pace(3), 15, `a ritmo constante, segundo ${p.t}, azar ${seed}`);
      if (p.t >= 400 && Number.isNaN(when) && Math.abs(pace(now) - pace(4)) < 10) when = p.t; if (p.t > 420 && p.t < 690) near(pace(now), pace(4), 15, `tras el cambio, segundo ${p.t}`);
    }
    assert.ok(when - 400 <= 15, `tarda ${when - 400} s`);
  }
  // Sin la velocidad del GPS sale de las posiciones. Parado, o sin señal, no hay ritmo.
  const t = tracker('outdoor'); let last = 0; for (const p of noisy('curva', { v: 3, total: 600, seed: 4, error: 1 })) { t.push(p); last = p.t; if (p.t > 20) near(t.speed(p.t), 3, 0.5, `segundo ${p.t}`); } assert.equal(t.speed(last + 11), 0);
  const s = tracker('outdoor'); for (const p of noisy('parado', { v: 0, secs: 60, seed: 4, doppler: true })) s.push(p); assert.equal(s.speed(60), 0);
});

test('T32-C8 · una hora ocupa menos de 60 KB, se recupera entera, y una ruta estropeada se rechaza', () => {
  for (const [v, kind] of /** @type {[number, string][]} */ ([[3, 'outdoor'], [8.5, 'cycling']])) { const r = run(noisy('curva', { v, total: v * 3600, seed: 9, baro: true, alt: (s) => 600 + 30 * Math.sin(s / 300) }), kind), text = encodeRoute(r); assert.ok(text.length < 60_000, `${text.length} letras a ${v} m/s`); }
  fc.assert(fc.property(anyRoute, (r) => {
    const back = decodeRoute(encodeRoute(r)); assert.ok(back); assert.equal(back.spots.length, r.spots.length); assert.equal(back.source, r.source); near(back.secs, r.secs, 0.051, 'tiempo');
    r.spots.forEach((s, i) => { const b = back.spots[i]; assert.ok(metres(s, b) < 1 && Math.abs(b.t - s.t) < 1 && Math.abs(b.d - s.d) < 1 && Math.abs(b.alt - s.alt) < 1 && b.via === s.via); });
    // Guardada y vuelta a guardar es la misma: no se va perdiendo.
    assert.equal(encodeRoute(back), encodeRoute(r));
  }), RUNS);
  const good = encodeRoute(run(noisy('recta', { v: 3, total: 900, seed: 1 })));
  fc.assert(fc.property(fc.nat(good.length - 1), fc.constantFrom(...'ABCxyz019+/'), (i, c) => { if (good[i] === c || good[i] === '=') return; assert.equal(decodeRoute(good.slice(0, i) + c + good.slice(i + 1)), null); assert.equal(decodeRoute(good.slice(0, i)), null); }), RUNS);
  fc.assert(fc.property(fc.uint8Array({ maxLength: 400 }), (b) => { assert.equal(decodeRoute(btoa(String.fromCharCode(...b))), null); }), RUNS);
  for (const bad of [null, 7, '', 'á', '====', `${good}AAAA`, 'A'.repeat(MAX_ROUTE + 4)]) assert.equal(decodeRoute(bad), null);
  assert.deepEqual(decodeRoute(encodeRoute({ source: 'none', secs: 0, spots: [] })), { source: 'none', secs: 0, spots: [] });
});

test('T32-C9 · cada punto nuevo cuesta lo mismo en el primer minuto que tras cuatro horas', () => {
  const t = tracker('outdoor'), all = [...noisy('curva', { v: 3, total: 3 * 4 * 3600, seed: 8, doppler: true })], n = all.length, tenth = Math.floor(n / 10), took = [0, 0];
  // Se mide dos veces cada tramo para que un parón del equipo no cuente: el primero sirve además para calentar.
  all.forEach((p, i) => { const k = i >= tenth && i < 2 * tenth ? 0 : i >= n - tenth ? 1 : -1, was = k >= 0 ? performance.now() : 0; t.push(p); t.speed(p.t); if (k >= 0) took[k] += performance.now() - was; });
  assert.ok(took[1] < took[0] * 3 + 20, `${took[0].toFixed(0)} ms al principio y ${took[1].toFixed(0)} al final`); assert.ok(took[1] / tenth < 1, 'menos de un milisegundo por punto'); assert.ok(t.spots.length > 3500 && length(t.finish(4 * 3600)) > 42_000);
});

test('T33-C3 · las cuentas de Android se comprueban con estas mismas rutas', async () => {
  // Si cambian las cuentas, `RUTAS=1 npm test` escribe el fichero otra vez y hay que cambiar también `Tracker.kt`.
  const file = new URL('rutas.txt', import.meta.url), num = (/** @type {number | null | undefined} */ n) => (n == null ? '-' : n.toFixed(2)), out = /** @type {string[]} */ ([]);
  const write = (/** @type {string} */ name, /** @type {string} */ kind, /** @type {(Fix | null)[]} */ fixes) => {
    const t = tracker(kind); out.push(`ruta ${name} ${kind}`); let last = 0, n = 0;
    for (const f of fixes) {
      if (!f) { t.pause(); out.push('x'); continue; } const p = { ...f, lat: Number(f.lat.toFixed(7)), lon: Number(f.lon.toFixed(7)), v: f.v == null ? null : Number(f.v.toFixed(2)) };
      t.push(p); last = p.t; out.push(`p ${p.t.toFixed(3)} ${p.lat.toFixed(7)} ${p.lon.toFixed(7)} ${p.acc.toFixed(1)} ${num(p.v)} ${num(p.alt)} ${num(p.baro)}`); if (++n % 20 === 0) out.push(`= ${last} ${t.dist.toFixed(4)} ${t.speed(last).toFixed(5)}`);
    }
    t.pause(); out.push('x', `= ${last} ${t.dist.toFixed(4)} ${t.speed(last).toFixed(5)}`); const r = t.finish(last), kms = splits(r).filter((x) => x.whole); let at = 0; out.push(['km', ...kms.map((x) => Math.round((at += x.secs) * 100) / 100)].join(' '));
  };
  const line = [...noisy('recta', { v: 3, total: 1500, seed: 21, doppler: true, baro: true, stopAt: 600, stop: 60 })];
  write('recta-con-parada', 'outdoor', line); write('calles', 'outdoor', [...noisy('calles', { v: 1.3, total: 450, seed: 22 })]); write('pista', 'outdoor', [...noisy('pista', { v: 4, total: 1300, seed: 23 })]);
  write('bici-con-hueco', 'cycling', [...noisy('curva', { v: 8, total: 2600, seed: 24, doppler: true })].filter((p) => p.t < 100 || p.t > 150));
  write('pausas-y-saltos', 'outdoor', [...line.slice(0, 150), null, ...line.slice(230, 300).map((p) => ({ ...p, t: p.t - 60 })), ...[241, 242].map((t) => ({ ...line[300], t, ...place(0, 4000) })), ...line.slice(300, 340).map((p) => ({ ...p, t: p.t - 50 })), ...Array.from({ length: 30 }, (_, k) => ({ ...line[300], t: 300 + k, ...place(3000 + 3 * k, 900) }))]);
  const text = `${out.join('\n')}\n`; if (process.env.RUTAS) await writeFile(file, text); assert.equal(await readFile(file, 'utf8'), text);
  // Leído línea a línea da lo mismo, y una línea a medias no estropea nada.
  let t = tracker('outdoor'), seen = 0; for (const l of text.split('\n')) { const [what, , kind] = l.split(' '); if (what === 'ruta') t = tracker(kind); else if (what === '=') { near(t.dist, Number(l.split(' ')[2]), 0.001, l); seen++; } else feed(t, l); } assert.ok(seen > 60);
  assert.equal(readLine('x'), 'pause'); for (const bad of ['', 'p 1 2', 'p 1 40 -3 5 - -', 'p a 40 -3 5 - - -', 'p - 40 -3 5 - - -', 'km 3']) assert.equal(readLine(bad), null, bad);
  assert.deepEqual(readLine('p 1.500 40.1 -3.2 4.5 - 650.00 -'), { t: 1.5, lat: 40.1, lon: -3.2, acc: 4.5, v: null, alt: 650, baro: null });
});

test('T35-C3 · el ritmo medio en marcha es el que saldrá al terminar, y afloja al pararse', () => {
  for (const [kind, v] of /** @type {[string, number][]} */ ([['outdoor', 1.4], ['outdoor', 3], ['cycling', 8]])) {
    const t = tracker(kind); assert.equal(t.mean(5), 0, 'sin puntos'); let s = 0; const step = () => t.push({ t: s, lat: 40.415 + (Math.min(s, 400) * v) / 111_195, lon: -3.683, acc: 4, v: s <= 400 ? v : 0 });
    for (; s <= 400; s++) { step(); if (s > 60) assert.ok(Math.abs(t.mean(s) / v - 1) < 0.04, `${kind} a ${v} m/s, en el segundo ${s}: ${t.mean(s)}`); }
    for (; s <= 800; s++) step(); assert.ok(Math.abs(t.mean(800) / (v / 2) - 1) < 0.06, 'parado la mitad del tiempo, la mitad de media');
  }
});

/** Una ruta recta, un punto cada diez metros. @param {number} total @param {(d: number) => number} v metros por segundo @param {(d: number) => number} [alt] @param {import('../src/route.js').Source} [source] @returns {Route} */
function straight(total, v, alt = () => 650, source = 'baro') { const spots = /** @type {Route['spots']} */ ([]); let t = 0; for (let d = 0; d <= total; d += 10) { spots.push({ t, ...place(d, 0), d, alt: alt(d), via: d ? '' : 'cut' }); t += 10 / v(d + 5); } return { source, secs: spots[spots.length - 1].t, spots }; }

test('T36-C2 · los parciales de kilómetros iguales son iguales, y los distintos se separan de la media lo que toca', () => {
  const even = splits(straight(5000, () => 1000 / 300)); assert.equal(even.length, 5); for (const k of even) { near(k.secs, 300, 0.01, 'kilómetro parejo'); assert.ok(k.whole); assert.deepEqual([k.up, k.down], [0, 0]); }
  // Cada kilómetro a un ritmo, con una cuesta arriba en el segundo y abajo en el cuarto; el último trozo no llega a uno.
  const pace = [240, 420, 300, 200, 360], r = straight(4500, (d) => 1000 / pace[Math.min(4, Math.floor(d / 1000))], (d) => 600 + 50 * Math.min(1, Math.max(0, (d - 1000) / 1000)) - 30 * Math.min(1, Math.max(0, (d - 3000) / 1000))), l = splits(r);
  assert.deepEqual(l.map((k) => Math.round(k.secs)), [240, 420, 300, 200, 180]); assert.deepEqual(l.map((k) => k.whole), [true, true, true, true, false]); near(l[1].up, 50, 1, 'sube'); near(l[3].down, 30, 1, 'baja'); assert.deepEqual([l[0].up, l[0].down, l[2].up, l[2].down], [0, 0, 0, 0]);
});

test('T36-C2 · los colores dicen dónde se fue más deprisa, y una ruta pareja sale pareja', () => {
  const l = tones(straight(4000, (d) => (d < 2000 ? 2.5 : 4))); assert.equal(l.length, 401); assert.ok(l.slice(0, 190).every((x) => x === 0)); assert.ok(l.slice(210).every((x) => x === TONES - 1)); assert.deepEqual(l, [...l].sort((a, b) => a - b), 'cambia poco a poco');
  // Un segundo de más o de menos en cada kilómetro no se ve como un cambio.
  const flat = tones(straight(4000, (d) => 3 + 0.02 * Math.sin(d / 200))); assert.ok(flat.every((x) => Math.abs(x - (TONES >> 1)) <= 1)); assert.ok(new Set(tones(straight(1000, () => 3))).size === 1);
  // Un salto del GPS no deja a los demás del mismo color.
  const odd = tones(straight(4000, (d) => (d > 1000 && d < 1060 ? 11 : d < 2000 ? 2.5 : 4))); assert.equal(odd[20], 0); assert.equal(odd[350], TONES - 1);
  fc.assert(fc.property(anyRoute, (r) => { const t = tones(r); assert.equal(t.length, r.spots.length); assert.ok(t.every((x) => Number.isInteger(x) && x >= 0 && x < TONES)); }), RUNS); assert.deepEqual(tones({ source: 'none', secs: 0, spots: [] }), []);
});

test('T36-C3 · el perfil recorre la ruta entera a partes iguales', () => {
  const r = straight(3000, () => 3, (d) => 600 + d / 100), p = profile(r, 30); assert.equal(p.length, 31); assert.deepEqual([p[0], p[30]], [{ d: 0, alt: 600 }, { d: 3000, alt: 630 }]); for (const x of p) near(x.alt, 600 + x.d / 100, 0.01, `a ${x.d} m`);
  assert.deepEqual(profile({ ...r, source: 'none' }), []); assert.deepEqual(profile({ source: 'gps', secs: 5, spots: r.spots.slice(0, 1) }), []);
});

test('T36-C4 · las alturas del mapa cambian el desnivel y nada más', () => {
  const r = straight(3000, () => 3, (d) => 600 + 25 * Math.sin(d / 40), 'gps'), real = (/** @type {number} */ d) => 640 + 40 * Math.sin((d / 3000) * Math.PI), done = withHeights(r, r.spots.map((s) => real(s.d))); assert.ok(done); assert.equal(done.source, 'map');
  assert.ok(summary(r).up > 200, 'con el GPS salía de más'); near(summary(done).up, 40, 1, 'subida'); near(summary(done).down, 40, 1, 'bajada'); assert.deepEqual({ ...summary(done), up: 0, down: 0 }, { ...summary(r), up: 0, down: 0 }); assert.deepEqual(done.spots.map(({ alt: _, ...s }) => s), r.spots.map(({ alt: _, ...s }) => s));
  // Falta algún punto suelto: vale el anterior. Faltan muchos: se queda como estaba.
  const holes = withHeights(r, r.spots.map((s, i) => (i % 20 === 0 ? null : real(s.d)))); near(summary(/** @type {Route} */ (holes)).up, 40, 1.5, 'con huecos'); assert.ok(holes?.spots.every((s) => s.alt > 600));
  assert.equal(withHeights(r, r.spots.map((s, i) => (i % 2 ? null : real(s.d)))), null); assert.equal(withHeights({ source: 'gps', secs: 0, spots: [] }, []), null); assert.equal(withHeights(r, r.spots.map((s) => real(s.d) + 900)), null, 'son de otro sitio');
  // Se sabe de dónde sale la altura sin leer la ruta entera.
  for (const source of /** @type {const} */ (['none', 'gps', 'baro', 'map'])) assert.equal(sourceOf(encodeRoute({ ...r, source })), source);
});

test('T36-C7 · las cuentas de una ruta de cuatro horas tardan menos de una décima', () => {
  const r = straight(43_000, (d) => 3 + Math.sin(d / 900) / 2, (d) => 650 + 60 * Math.sin(d / 1500)), all = () => { summary(r); splits(r); tones(r); profile(r); }; assert.ok(r.spots.length > 4000); all();
  const from = performance.now(); all(); const took = performance.now() - from; assert.ok(took < 100, `${took.toFixed(0)} ms`);
});
