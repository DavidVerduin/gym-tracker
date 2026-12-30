/** Lo entrenado en una semana, contado en series por músculo. Es la única cuenta: la usan las recomendaciones, el mapa muscular y el análisis. */
import { isCardio } from './cardio.js';
import { setsOf } from './training.js';

/** @typedef {import('./training.js').Session} Session */
/** @typedef {import('./training.js').Item} Item */
/** @typedef {import('./plan.js').Done} Done */

/** Cuándo empieza la semana de ese momento: el lunes a las 0:00, en la hora del dispositivo. @param {number} ms @param {number} [after] cuántas semanas más tarde */
export function weekStart(ms, after = 0) { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + 7 * after).getTime(); }
/** Series hechas de cada ejercicio en las sesiones que empezaron entre dos momentos. @param {Session[]} sessions @param {Item[]} items @param {Done[]} sets @param {number} from @param {number} to @returns {Map<string, number>} */
export function seriesBetween(sessions, items, sets, from, to) {
  const inside = new Set(sessions.filter((s) => s.start >= from && s.start < to).map((s) => s.id)), by = setsOf(sets), out = new Map();
  for (const i of items) { const n = inside.has(i.session) ? by.get(i.id)?.length ?? 0 : 0; if (n) out.set(i.exercise, (out.get(i.exercise) ?? 0) + n); }
  return out;
}
/** Series por músculo: cada serie cuenta 1 para los principales y media para los secundarios. El cardio no cuenta: taparía el aviso de los que faltan. @param {Iterable<[{ muscles: string[], secondary: string[], measure?: string } | null | undefined, number]>} list @returns {Record<string, number>} */
export function muscleSeries(list) {
  /** @type {Record<string, number>} */
  const out = {};
  for (const [x, n] of list) { if (isCardio(x?.measure)) continue; for (const m of x?.muscles ?? []) out[m] = (out[m] ?? 0) + n; for (const m of x?.secondary ?? []) if (!x?.muscles.includes(m)) out[m] = (out[m] ?? 0) + n / 2; }
  return out;
}
