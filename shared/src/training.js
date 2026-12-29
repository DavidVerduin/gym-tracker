/** Qué cambios hay que guardar en cada paso de una sesión. Aquí no se guarda nada: solo se calcula, igual en la web y en la APK. */
import { rowsOf } from './plan.js';

/** @typedef {import('../client/engine.js').Change} Change */
/** @typedef {import('./plan.js').Done} Done */
/** @typedef {import('./plan.js').Row} Row */
/** @typedef {{ id: string, name: string, start: number, end?: number | null, template?: string | null, note?: string }} Session */
/** @typedef {{ id: string, session: string, exercise: string, order: number, rest?: number | null, plan: string }} Item */
/** Un ejercicio de la sesión, con sus series en orden. @typedef {{ item: Item, rows: Row[], done: number }} Card */

const byOrder = (/** @type {{ order: number, id: string }} */ a, /** @type {{ order: number, id: string }} */ b) => a.order - b.order || (a.id < b.id ? -1 : 1);
/** La sesión en marcha. Si hubiera dos abiertas, la que empezó más tarde: la misma en todos los dispositivos. @param {Session[]} l */
export const activeOf = (l) => l.filter((s) => !s.end).sort((a, b) => b.start - a.start || (a.id < b.id ? -1 : 1))[0] ?? null;
/** Las series hechas de cada ejercicio de sesión. @param {Done[]} sets */
export function setsOf(sets) { /** @type {Map<string, Done[]>} */ const m = new Map(); for (const s of sets) { const l = m.get(s.item); if (l) l.push(s); else m.set(s.item, [s]); } return m; }
/** @param {string} session @param {Item[]} items @param {Done[]} sets @returns {Card[]} */
export function cardsOf(session, items, sets) {
  const mine = items.filter((i) => i.session === session).sort(byOrder), by = setsOf(sets);
  return mine.map((item) => { const rows = rowsOf(item, by.get(item.id) ?? []); return { item, rows, done: rows.filter((r) => r.id).length }; });
}
/** @param {Card} c */
export const isFull = (c) => c.done === c.rows.length;

/** Apunta series con lo que tienen previsto. @param {Card} c @param {Row[]} rows @param {number} at @returns {Change[]} */
export const log = ({ item }, rows, at) => rows.filter((r) => !r.id).map(({ slot, weight, reps, secs }, i) => ({ do: 'create', entity: 'set', fields: { item: item.id, slot, at: at + i, weight, reps, secs } }));
/** Sube o baja un ejercicio. Dos dispositivos pueden haber dado el mismo puesto a dos ejercicios, así que se numeran todos. @param {Card[]} cards @param {number} from @param {number} to @returns {Change[]} */
export function move(cards, from, to) {
  const l = cards.map((c) => c.item); l.splice(to, 0, ...l.splice(from, 1));
  return l.flatMap(({ id, order }, i) => (order === i ? [] : [{ do: 'edit', id, changes: { order: i } }]));
}
