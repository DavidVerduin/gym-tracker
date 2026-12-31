/** Qué cambios hay que guardar en cada paso de una sesión. Aquí no se guarda nada: solo se calcula, igual en la web y en la APK. */
import { climbOf, decodeLegs, encodeLegs, isCardio } from './cardio.js';
import { decodePlan, encodePlan, isLaps, loadOf, MAX_SETS, NO_LEGS, rowsOf } from './plan.js';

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
export const log = ({ item }, rows, at) => rows.filter((r) => !r.id).map(({ slot, weight, reps, secs, legs }, i) => ({ do: 'create', entity: 'set', fields: { item: item.id, slot, at: at + i, ...(legs ? { legs } : { weight, reps, secs }) } }));
/** Sube o baja un ejercicio. Dos dispositivos pueden haber dado el mismo puesto a dos ejercicios, así que se numeran todos. @param {{ item: { id: string, order: number } }[]} cards @param {number} from @param {number} to @returns {Change[]} */
export function move(cards, from, to) {
  const l = cards.map((c) => c.item); l.splice(to, 0, ...l.splice(from, 1));
  return l.flatMap(({ id, order }, i) => (order === i ? [] : [{ do: 'edit', id, changes: { order: i } }]));
}
/** Apunta series y, si con ellas se empieza el ejercicio, lo coloca detrás del último terminado. @param {Card[]} cards @param {Card} c @param {Row[]} rows @param {number} at @returns {Change[]} */
export function record(cards, c, rows, at) {
  const out = log(c, rows, at); return out.length ? [...out, ...settle(cards, c)] : out;
}
/** Lo que se empieza va detrás del último terminado. @param {Card[]} cards @param {Card} c @returns {Change[]} */
function settle(cards, c) {
  if (c.done) return []; const from = cards.indexOf(c), to = cards.filter((x) => x !== c).map(isFull).lastIndexOf(true) + 1;
  return from === to ? [] : move(cards, from, to);
}
/** El que toca después de un ejercicio: el primero sin terminar que tenga detrás o, si no hay, el primero de todos. @template {Card} T @param {T[]} cards @param {string} id @returns {T | null} */
export const nextOf = (cards, id) => { const i = cards.findIndex((c) => c.item.id === id); return [...cards.slice(i + 1), ...cards.slice(0, i)].find((c) => !isFull(c)) ?? null; };

/** El plan con sitio para cada serie, también para las que se apuntaron de más. @param {Card} c */
function planOf({ item, rows }) { const p = decodePlan(item.plan); for (const r of rows) while (p.length <= r.slot) p.push(loadOf(r)); return p; }
/** @param {Card} c @param {Load[]} p @returns {Change[]} */
const edit = ({ item }, p) => { const plan = encodePlan(p); return plan === item.plan ? [] : [{ do: 'edit', id: item.id, changes: { plan } }]; };

/** Desmarca series. Lo que se apuntó en ellas queda como previsto, para no tener que escribirlo otra vez. @param {Card} c @param {Row[]} rows @returns {Change[]} */
export function unlog(c, rows) {
  const p = planOf(c), gone = rows.filter((r) => r.id); for (const r of gone) p[r.slot] = loadOf(r);
  return [...edit(c, p), ...gone.map((r) => /** @type {Change} */ ({ do: 'delete', id: r.id }))];
}
/** @param {string} item @param {number} slot @param {{ id: string, legs: string, at: number }} r @returns {Change} */
const lap = (item, slot, { id, legs, at }) => ({ do: 'create', entity: 'set', id, fields: { item, slot, at, legs } });
/**
 * Apunta una ruta grabada en su ejercicio: es la vuelta que tocaba y, si ya estaban todas, una más. Si aún no se había hecho nada, lo previsto deja su sitio a lo que se ha hecho.
 * Nulo si no cabe. @param {Card[]} cards @param {Card} c @param {{ id: string, legs: string, at: number }} r `id`: el de la vuelta @returns {Change[] | null}
 */
export function logRoute(cards, c, r) {
  const legs = loadOf({ weight: null, reps: null, secs: null, legs: r.legs }), p = c.done ? planOf(c) : [], slot = c.done ? c.rows.find((x) => !x.id)?.slot ?? p.length : 0;
  if (slot >= MAX_SETS) return null; p[slot] = legs; return [...edit(c, p), lap(c.item.id, slot, r), ...settle(cards, c)];
}
/** Corrige la subida de una ruta ya apuntada, y lo previsto si era lo mismo. Si alguien la ha cambiado a mano, no la toca. @param {Item} item @param {Done} done @param {number} was @param {number} now @returns {Change[]} */
export function reclimb(item, done, was, now) {
  const [l, ...more] = decodeLegs(done.legs), climb = climbOf(now); if (!done.legs || more.length || l.climb !== climbOf(was) || climb === l.climb) return [];
  const legs = encodeLegs([{ ...l, climb }]), p = decodePlan(item.plan); if (p[done.slot]?.legs === done.legs) p[done.slot] = { ...p[done.slot], legs };
  return [...edit({ item, rows: [], done: 0 }, p), { do: 'edit', id: done.id, changes: { legs } }];
}
/** Lo mismo en un ejercicio nuevo, por si el suyo ya no está o no le cabe otra. @param {{ session: string, item: string, exercise: string, order: number }} i @param {{ id: string, legs: string, at: number }} r @returns {Change[]} */
export const newRoute = ({ session, item, exercise, order }, r) => [{ do: 'create', entity: 'item', id: item, fields: { session, exercise, order, plan: r.legs } }, lap(item, 0, r)];
/** Cambia un dato en unas series: en las hechas, lo que se hizo; en las demás, lo previsto. @param {Card} c @param {Row[]} rows @template {keyof Load} F @param {F} field @param {(v: Load[F]) => Load[F]} to @returns {Change[]} */
export function change(c, rows, field, to) {
  const p = decodePlan(c.item.plan); for (const r of rows) if (!r.id) p[r.slot] = { ...p[r.slot], [field]: to(r[field]) };
  return [...edit(c, p), ...rows.filter((r) => r.id).map((r) => /** @type {Change} */ ({ do: 'edit', id: r.id, changes: { [field]: to(r[field]) } }))];
}
/** Una serie más, igual que la última. @param {Card} c @returns {Change[]} */
export function addRow(c) { const p = planOf(c); return p.length < MAX_SETS ? edit(c, [...p, loadOf(c.rows[c.rows.length - 1])]) : []; }
/** Deja `n` series: las que faltan, iguales que la última; y si sobran, se quitan del final las que no estén hechas. @param {Card} c @param {number} n @returns {Change[]} */
export function resize(c, n) {
  const p = planOf(c), done = Math.max(0, ...c.rows.map((r) => (r.id ? r.slot + 1 : 0))), size = Math.min(MAX_SETS, Math.max(1, done, n)), last = loadOf(c.rows[c.rows.length - 1]);
  return edit(c, [...p.slice(0, size), ...Array(Math.max(0, size - p.length)).fill(last)]);
}
/** Cambia todo lo previsto por otra cosa. Lo que estuviera hecho se desmarca. @param {Card} c @param {string} plan @returns {Change[]} */
export const reshape = (c, plan) => [...edit(c, decodePlan(plan)), ...c.rows.flatMap((r) => (r.id ? [/** @type {Change} */ ({ do: 'delete', id: r.id })] : []))];
/** Quita una serie y recoloca las siguientes. @param {Card} c @param {Row} row @returns {Change[]} */
export function removeRow(c, row) {
  /** @type {Change[]} */
  const gone = row.id ? [{ do: 'delete', id: row.id }] : [];
  if (c.rows.some((r) => r !== row && r.slot === row.slot)) return gone; // dos dispositivos apuntaron a la vez la misma: basta con quitar esa
  const p = planOf(c); p.splice(row.slot, 1);
  return [...edit(c, p), ...gone, ...c.rows.filter((r) => r.id && r.slot > row.slot).map((r) => /** @type {Change} */ ({ do: 'edit', id: r.id, changes: { slot: r.slot - 1 } }))];
}

/** Lo hecho de un ejercicio en cada sesión, de la más nueva a la más antigua. `plan` son todas sus series, también las que quedaron sin hacer. @typedef {{ session: Session, item: Item, rows: Row[], plan: string }} Past */
/** @param {string} exercise @param {Session[]} sessions @param {Item[]} items @param {Map<string, Done[]>} by @param {string} [skip] sesión que no cuenta @param {number} [before] solo las que empezaron antes @returns {Past[]} */
export function pastOf(exercise, sessions, items, by, skip, before = Infinity) {
  const names = new Map(sessions.filter((s) => s.start < before).map((s) => [s.id, s])), out = [];
  for (const item of items) { const session = names.get(item.session), sets = by.get(item.id); if (item.exercise === exercise && session && sets && session.id !== skip) { const rows = rowsOf(item, sets); out.push({ session, item, rows: rows.filter((r) => r.id), plan: encodePlan(rows) }); } }
  return out.sort((a, b) => b.session.start - a.session.start || byOrder(a.item, b.item));
}

/** Sin apuntar nada en este tiempo, la sesión se da por olvidada. */
export const IDLE = 4 * 3_600_000;
/** Cuándo se hizo algo por última vez. @param {Session} s @param {Done[]} sets las suyas */
const lastOf = (s, sets) => sets.reduce((a, x) => Math.max(a, x.at), s.start);
/** @param {Session} s @param {Done[]} sets @param {number} now */
export const isForgotten = (s, sets, now) => now - lastOf(s, sets) > IDLE;
/** Cuándo termina una sesión que se cierra ahora. Si se quedó olvidada, en su última serie: así no se guarda con horas de más. @param {Session} s @param {Done[]} sets @param {number} now */
export const endOf = (s, sets, now) => (isForgotten(s, sets, now) ? lastOf(s, sets) : Math.max(now, s.start));

/** Lo que se va a hacer de un ejercicio: lo de la última vez o, si no hay, lo dado, tres series o un cardio de seguido por rellenar. Lo de cuando se medía de otra forma no vale. @param {Past | undefined} past @param {import('./exercises.js').Measure} measure @param {string} [plan] */
export const planFor = (past, measure, plan) => [past?.plan, plan].find((p) => p && isLaps(p) === isCardio(measure)) ?? (isCardio(measure) ? NO_LEGS : Array(3).fill(measure === 'time' ? '::30' : ':10:').join(';'));
/** @typedef {{ exercise: string, plan: string, rest?: number | null }} Todo */
/** Empieza una sesión o, con `end`, guarda una que ya pasó. @param {{ id: string, name: string, start: number, end?: number, template?: string | null }} s @param {Todo[]} todo @returns {Change[]} */
export const begin = ({ id, name, start, end, template }, todo) => [{ do: 'create', entity: 'session', id, fields: { name, start, ...(end === undefined ? {} : { end }), ...(template ? { template } : {}) } }, ...add(id, todo, 0)];
/** @param {string} session @param {Todo[]} todo @param {number} order a partir de qué puesto @returns {Change[]} */
export const add = (session, todo, order) => todo.map(({ exercise, plan, rest }, i) => ({ do: 'create', entity: 'item', fields: { session, exercise, order: order + i, plan, ...(rest == null ? {} : { rest }) } }));
/** Una sesión ya terminada, con un solo ejercicio y todo hecho. @param {{ id: string, item: string, name: string, start: number, end: number, exercise: string, plan: string }} s @returns {Change[]} */
export const whole = ({ id, item, name, start, end, exercise, plan }) => [...begin({ id, name, start, end }, []), { do: 'create', entity: 'item', id: item, fields: { session: id, exercise, order: 0, plan } }, ...log({ item: { id: item, session: id, exercise, order: 0, plan }, rows: [], done: 0 }, rowsOf({ plan }, []), start)];
/** Quita un ejercicio con sus series, o una sesión entera. @param {Card[]} cards @param {string} [session] @returns {Change[]} */
export const drop = (cards, session) => [...cards.flatMap((c) => [...c.rows.flatMap((r) => (r.id ? [r.id] : [])), c.item.id]), ...(session ? [session] : [])].map((id) => ({ do: 'delete', id }));

/**
 * Deja una sola sesión en marcha cuando dos dispositivos empezaron la suya sin conexión: lo hecho en la otra pasa a la que sigue.
 * Si la otra era de otro rato, se cierra en su última serie. @param {Session[]} sessions @param {Item[]} items @param {Done[]} sets @returns {Change[]}
 */
export function joinOpen(sessions, items, sets) {
  const main = activeOf(sessions); if (!main) return [];
  /** @type {Change[]} */
  const out = []; let order = Math.max(-1, ...items.filter((i) => i.session === main.id).map((i) => i.order)) + 1, start = main.start;
  for (const s of sessions.filter((x) => !x.end && x !== main).sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1))) {
    const cards = cardsOf(s.id, items, sets), done = cards.filter((c) => c.done), mine = done.flatMap((c) => sets.filter((x) => x.item === c.item.id));
    if (!done.length) out.push(...drop(cards, s.id));
    else if (isForgotten(s, mine, main.start)) out.push({ do: 'edit', id: s.id, changes: { end: lastOf(s, mine) } });
    else { start = Math.min(start, s.start); out.push(...done.map((c) => /** @type {Change} */ ({ do: 'edit', id: c.item.id, changes: { session: main.id, order: order++ } })), ...drop(cards.filter((c) => !c.done), s.id)); }
  }
  return start < main.start ? [...out, { do: 'edit', id: main.id, changes: { start } }] : out;
}
/** Las últimas sesiones terminadas para repetir, sin repetir nombre. @param {Session[]} l @param {number} max */
export function recent(l, max) { const seen = new Set(); return l.filter((s) => s.end).sort((a, b) => b.start - a.start).filter((s) => !seen.has(s.name) && seen.add(s.name)).slice(0, max); }
