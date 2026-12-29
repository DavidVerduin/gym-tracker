/** Copia de todos los datos en un solo bloque, para abrir deprisa: con tres años de entrenamientos, Chrome tarda casi un segundo en leerlos sueltos y 40 ms en leerlos juntos. */
import { req } from './db.js';

/** @typedef {import('../src/ops.js').Rec} Rec */
/** @typedef {import('./db.js').Stores} Stores */

const MAX_LOOSE = 1000;
/** Apunta qué ha cambiado desde que se hizo la copia, en la misma transacción que el cambio. Si es mucho, la copia ya no ahorra nada y se tira. @param {Stores} s @param {Iterable<string>} ids */
export async function touch(s, ids) {
  const old = /** @type {string[] | undefined} */ (await req(s.block.get('loose'))); if (!old) return;
  const loose = [...new Set([...old, ...ids])]; if (loose.length > MAX_LOOSE) s.block.clear(); else s.block.put(loose, 'loose');
}
/** Todos los datos: los de la copia y, uno a uno, los que han cambiado después. @param {Stores} s @returns {Promise<Map<string, Rec>>} */
export async function readAll(s) {
  const loose = /** @type {string[] | undefined} */ (await req(s.block.get('loose'))), by = (/** @type {Rec[]} */ l) => new Map(l.map((r) => [r.id, r]));
  if (!loose) return by(await req(s.recs.getAll()));
  const all = by(await req(s.block.get('recs'))), fresh = await Promise.all(loose.map((id) => /** @type {Promise<Rec | undefined>} */ (req(s.recs.get(id)))));
  loose.forEach((id, i) => { const r = fresh[i]; if (r) all.set(id, r); else all.delete(id); }); return all;
}
/** Hace la copia, o la rehace si se ha quedado atrás. Con pocos datos no hace falta. @param {{ tx: <T>(names: string[], mode: IDBTransactionMode, fn: (s: Stores) => Promise<T>) => Promise<T> }} db @param {number} least datos a partir de los que se copia @param {number} behind cambios a partir de los que se rehace */
export const pack = (db, least = 500, behind = 200) => db.tx(['recs', 'block'], 'readwrite', async (s) => {
  const loose = await req(s.block.get('loose')); if (loose ? loose.length < behind : (await req(s.recs.count())) < least) return false;
  const all = await readAll(s); s.block.put([...all.values()], 'recs'); s.block.put([], 'loose'); return true;
});
