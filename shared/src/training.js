/** Qué cambios hay que guardar en cada paso de una sesión. Aquí no se guarda nada: solo se calcula, igual en la web y en la APK. */
import { decodePlan, encodePlan, MAX_SETS, rowsOf } from './plan.js';

/** @typedef {import('../client/engine.js').Change} Change */
/** @typedef {import('./plan.js').Done} Done */
/** @typedef {import('./plan.js').Row} Row */
/** @typedef {import('./plan.js').Load} Load */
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

const load = (/** @type {Load} */ { weight, reps, secs }) => ({ weight, reps, secs });
/** El plan con sitio para cada serie, también para las que se apuntaron de más. @param {Card} c */
function planOf({ item, rows }) { const p = decodePlan(item.plan); for (const r of rows) while (p.length <= r.slot) p.push(load(r)); return p; }
/** @param {Card} c @param {Load[]} p @returns {Change[]} */
const edit = ({ item }, p) => { const plan = encodePlan(p); return plan === item.plan ? [] : [{ do: 'edit', id: item.id, changes: { plan } }]; };

/** Desmarca series. Lo que se apuntó en ellas queda como previsto, para no tener que escribirlo otra vez. @param {Card} c @param {Row[]} rows @returns {Change[]} */
export function unlog(c, rows) {
  const p = planOf(c), gone = rows.filter((r) => r.id); for (const r of gone) p[r.slot] = load(r);
  return [...edit(c, p), ...gone.map((r) => /** @type {Change} */ ({ do: 'delete', id: r.id }))];
}
/** Cambia un dato en unas series: en las hechas, lo que se hizo; en las demás, lo previsto. @param {Card} c @param {Row[]} rows @param {keyof Load} field @param {(v: number | null) => number | null} to @returns {Change[]} */
export function change(c, rows, field, to) {
  const p = decodePlan(c.item.plan); for (const r of rows) if (!r.id) p[r.slot] = { ...p[r.slot], [field]: to(r[field]) };
  return [...edit(c, p), ...rows.filter((r) => r.id).map((r) => /** @type {Change} */ ({ do: 'edit', id: r.id, changes: { [field]: to(r[field]) } }))];
}
/** Una serie más, igual que la última. @param {Card} c @returns {Change[]} */
export function addRow(c) { const p = planOf(c); return p.length < MAX_SETS ? edit(c, [...p, load(c.rows[c.rows.length - 1])]) : []; }
/** Quita una serie y recoloca las siguientes. @param {Card} c @param {Row} row @returns {Change[]} */
export function removeRow(c, row) {
  /** @type {Change[]} */
  const gone = row.id ? [{ do: 'delete', id: row.id }] : [];
  if (c.rows.some((r) => r !== row && r.slot === row.slot)) return gone; // dos dispositivos apuntaron a la vez la misma: basta con quitar esa
  const p = planOf(c); p.splice(row.slot, 1);
  return [...edit(c, p), ...gone, ...c.rows.filter((r) => r.id && r.slot > row.slot).map((r) => /** @type {Change} */ ({ do: 'edit', id: r.id, changes: { slot: r.slot - 1 } }))];
}

/** Lo hecho de un ejercicio en cada sesión, de la más nueva a la más antigua. @typedef {{ session: Session, item: Item, rows: Row[] }} Past */
/** @param {string} exercise @param {Session[]} sessions @param {Item[]} items @param {Map<string, Done[]>} by @param {string} [skip] sesión que no cuenta @returns {Past[]} */
export function pastOf(exercise, sessions, items, by, skip) {
  const names = new Map(sessions.map((s) => [s.id, s])), out = [];
  for (const item of items) { const session = names.get(item.session), sets = by.get(item.id); if (item.exercise === exercise && session && sets && session.id !== skip) out.push({ session, item, rows: rowsOf(item, sets).filter((r) => r.id) }); }
  return out.sort((a, b) => b.session.start - a.session.start || byOrder(a.item, b.item));
}
