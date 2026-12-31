/** Las rutas grabadas en este dispositivo y cómo se ponen al día con el servidor. Van aparte de los demás datos porque ocupan mucho más: cada una se envía sola y solo si ha cambiado. */
import { BRIEF, brief } from '../src/brief.js';
import { decodeRoute, sourceOf } from '../src/route.js';
import { openDb, req } from './db.js';
import { SyncError } from './sync.js';

/**
 * `text` es nulo si se ha borrado. `sent`: si el servidor ya lo sabe. `at`: cuándo se cambió, para saber cuál vale. `seq`: el número que le dio el servidor.
 * @typedef {{ id: string, text: string | null, sent: boolean, at: number, seq?: number }} Row
 * Lo que se sabe de una ruta sin leerla. Sin `brief`, se ha borrado o está estropeada. @typedef {{ id: string, here: boolean, sent: boolean, source?: import('../src/route.js').Source, brief: import('../src/brief.js').Brief | null }} Light
 * @typedef {ReturnType<typeof openRoutes>} Store
 */

/** @param {IDBFactory} idb @param {string} name @param {(row: Light) => void} [changed] Se llama con cada una que cambia. */
export function openRoutes(idb, name, changed = () => {}) {
  /** @type {ReturnType<typeof openDb> | undefined} */ let db;
  /** @template T @param {IDBTransactionMode} mode @param {(routes: IDBObjectStore, briefs: IDBObjectStore) => Promise<T>} fn @returns {Promise<T>} */
  const tx = async (mode, fn) => (await (db ??= openDb(idb, name, 2, (d, from) => { if (!from) d.createObjectStore('routes', { keyPath: 'id' }); d.createObjectStore('briefs', { keyPath: 'id' }); }))).tx(['routes', 'briefs'], mode, (s) => fn(s['routes'], s['briefs']));
  /** @param {Row} row @returns {Light} */
  const lighten = ({ id, text, sent }) => { const r = decodeRoute(text); return { id, here: !!text, sent, source: text ? sourceOf(text) : undefined, brief: r && brief(r) }; };
  /** Cambia una fila según lo que haya en ese momento: entre leer y guardar no se cuela otro cambio. @param {string} id @param {(old: Row | undefined) => Row | null} fn Nulo: se deja como está. */
  const change = async (id, fn) => { const done = await tx('readwrite', async (s, briefs) => { const old = await req(s.get(id)), next = fn(old); if (!next) return null; const known = old && old.text === next.text ? await req(briefs.get(id)) : null, light = known ? { ...known, sent: next.sent } : lighten(next); s.put(next); await req(briefs.put(light)); return { next, light }; }); if (done) changed(done.light); return done?.next ?? null; };
  /** Un cambio hecho aquí vale más que lo que había, aunque el reloj vaya atrasado. @param {string} id @param {string | null} text @param {number} [now] */
  const write = (id, text, now = Date.now()) => change(id, (old) => ({ ...old, id, text, sent: false, at: Math.max(now, (old?.at ?? 0) + 1) }));
  return {
    /** @returns {Promise<Row[]>} */ rows: () => tx('readonly', (s) => req(s.getAll())),
    /** Lo que se sabe de todas. De las que no se sabe, o se sabía con otras cuentas, se averigua ahora y ya queda. @returns {Promise<Light[]>} */
    async lights() {
      const [ids, all] = await tx('readonly', async (s, briefs) => /** @type {const} */ ([/** @type {string[]} */ (await req(s.getAllKeys())), /** @type {Light[]} */ (await req(briefs.getAll()))])), known = new Map(all.map((l) => [l.id, l]));
      for (const id of ids) { const l = known.get(id); if (!l || (l.brief && l.brief.v !== BRIEF)) known.set(id, await tx('readwrite', async (s, briefs) => { const l = lighten(await req(s.get(id))); await req(briefs.put(l)); return l; })); } return [...known.values()];
    },
    /** @param {string} id @returns {Promise<Row | undefined>} */ get: (id) => tx('readonly', (s) => req(s.get(id))),
    change, write,
    /** Lo que no decide nadie, como corregir la altura con un mapa: vale más que lo que mejora, pero menos que lo que se haya hecho después en otro dispositivo. @param {string} id @param {string} text */
    improve: (id, text) => change(id, (old) => (old?.text ? { ...old, text, sent: false, at: old.at + 1 } : null)),
    async close() { (await db)?.close(); },
  };
}

/**
 * Sube lo pendiente y trae lo nuevo. Se puede cortar en cualquier paso: la próxima vez sigue donde estaba.
 * @param {{ store: Store, top: number | undefined, seen: { get: () => number, set: (n: number) => void }, send: (method: string, path: string, body?: unknown) => Promise<{ status: number, body: any }> }} o
 *   `top`: el último cambio que dice tener el servidor. `seen`: hasta cuál se ha traído.
 */
export async function syncRoutes({ store, top, seen, send }) {
  if (top === undefined) return; // un servidor de antes de las rutas: lo pendiente espera a que se actualice
  const ask = async (/** @type {string} */ method, /** @type {string} */ path, /** @type {unknown} */ body = undefined) => { const r = await send(method, path, body); if (r.status === 401 || r.status >= 500) throw new SyncError(r.status, r.body?.error ?? 'No se ha podido sincronizar una ruta'); return r; };
  const list = async (/** @type {number} */ after) => /** @type {{ id: string, at: number, seq: number, gone: boolean }[]} */ ((await ask('GET', `/routes?after=${after}`)).body.routes);
  if (top < seen.get()) { // el servidor ha vuelto a una copia de antes: lo que allí falte se sube otra vez
    const there = new Map((await list(0)).map((x) => [x.id, x.at])); for (const r of await store.rows()) if (r.sent && (there.get(r.id) ?? 0) < r.at) await store.change(r.id, (old) => (old ? { ...old, sent: false } : null)); seen.set(0);
  }
  const mine = (await store.rows()).filter((r) => !r.sent);
  for (const row of mine) {
    const r = await ask('PUT', `/routes/${row.id}`, { text: row.text, at: row.at }); if (r.status === 404) return; // ya no guarda rutas, como uno vuelto a una versión de antes: esperan
    if (r.status !== 200) console.warn('Ruta rechazada:', r.body?.error); // insistir no serviría de nada
    // Si ha cambiado mientras se enviaba, sigue pendiente. Si en el servidor hay algo más nuevo, se trae ahora.
    await store.change(row.id, (now) => (now?.at === row.at ? { ...now, sent: true, ...(r.status === 200 && !r.body.stale ? { seq: r.body.seq } : {}) } : null));
  }
  if (!mine.length && top <= seen.get()) return;
  for (const x of await list(seen.get())) {
    const old = await store.get(x.id);
    if (old?.seq !== x.seq && !(old && !old.sent && old.at > x.at)) {
      const r = x.gone ? { status: 200, body: { ...x, text: null } } : await ask('GET', `/routes/${x.id}`);
      if (r.status === 200) await store.change(x.id, (now) => (now && !now.sent && now.at > r.body.at ? null : { id: x.id, text: r.body.text, at: r.body.at, seq: r.body.seq, sent: true })); // si se ha borrado mientras tanto, viene después en la lista
    }
    seen.set(x.seq);
  }
}
