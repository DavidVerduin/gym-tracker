/** Metas: cuánto falta y cuándo se consiguieron. Sale siempre de lo apuntado y no se guarda: si se deshace la serie que cumplió una, vuelve a estar pendiente. */
import { isCardio, totals } from './cardio.js';
import { formOf, nearRun, runText } from './cardio-progress.js';
import { loadText } from './load.js';
import { MUSCLES } from './muscles.js';
import { encodePlan, rowsOf } from './plan.js';
import { muscleSeries, weekStart } from './week.js';

/** @typedef {import('./plan.js').Load} Load */
/** @typedef {import('./plan.js').Done} Done */
/** @typedef {import('./training.js').Session} Session */
/** Una marca en un ejercicio, sesiones por semana, series semanales de un músculo o minutos semanales de cardio. `due`: hasta qué día, incluido. `closed`: cuándo se dejó. @typedef {{ id: string, type: 'mark' | 'sessions' | 'muscle' | 'cardio', exercise?: string | null, weight?: number | null, reps?: number | null, secs?: number | null, dist?: number | null, muscle?: string | null, count?: number | null, from: number, due?: string | null, closed?: number | null }} Goal */
/** @typedef {{ sessions: Session[], items: import('./training.js').Item[], by: Map<string, Done[]>, exercise: (id: string) => { name: string, muscles: string[], secondary: string[], measure: import('./exercises.js').Measure } | null, tracks?: import('./cardio-progress.js').Tracks }} Log */
/**
 * `state`: en marcha, conseguida, vencida o cerrada. Las semanales están conseguidas hasta el lunes, y entonces empiezan de cero.
 * `ratio`: cuánto llevas, de 0 a 1. `value`: en las semanales, las de esta semana. `best`: en las marcas, la serie que más se ha acercado. `hits`: cada vez que se ha conseguido y en qué sesión. `streak`: semanas seguidas.
 * @typedef {{ state: 'open' | 'met' | 'late' | 'closed', ratio: number, value: number, best: Done | null, hits: { session: string, at: number }[], streak: number }} Check
 */

/** Cuándo se acaba el plazo: al terminar ese día, en la hora del dispositivo. @param {string | null | undefined} due */
export function dueEnd(due) { if (!due) return Infinity; const [y, m, d] = due.split('-').map(Number); return new Date(y, m - 1, d + 1).getTime(); }
/** Cuánto se acerca una serie a la marca: manda lo que más le falta. @param {Goal} g @param {Load} s */
const near = (g, s) => Math.min(1, ...(/** @type {('weight' | 'reps' | 'secs')[]} */ (['weight', 'reps', 'secs'])).flatMap((k) => (g[k] ? [(s[k] ?? 0) / /** @type {number} */ (g[k])] : [])));

/** @param {Goal} g @param {Log} log @param {number} now @returns {Check} */
export function check(g, { sessions, items, by, exercise, tracks }, now) {
  // Hasta que no se termina, la sesión no cuenta: el aviso sale en el resumen y no a mitad.
  const end = dueEnd(g.due), done = sessions.filter((s) => s.end && s.start < (g.closed ?? Infinity)).sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1)), of = new Map(done.map((s) => [s.id, /** @type {import('./training.js').Item[]} */ ([])])); for (const i of items) of.get(i.session)?.push(i);
  const state = (/** @type {boolean} */ met) => (g.closed ? 'closed' : met ? 'met' : now >= end ? 'late' : 'open');
  if (g.type === 'mark') {
    // La fecha es la de la sesión, aunque la serie se apuntara o se corrigiera otro día.
    /** @type {Done | null} */
    let best = null, ratio = 0; const hits = [], cardio = isCardio(exercise(g.exercise ?? '')?.measure);
    // En el cardio cuenta lo hecho de seguido: en unos intervalos, la media no dice lo que se tardó en una distancia.
    const mine = (/** @type {import('./training.js').Item} */ i) => { const sets = by.get(i.id) ?? []; return cardio && sets.length && formOf({ plan: encodePlan(rowsOf(i, sets)) }) !== 'steady' ? [] : sets; };
    for (const s of done) for (const x of (of.get(s.id) ?? []).filter((i) => i.exercise === g.exercise).flatMap(mine).sort((a, b) => a.at - b.at)) { const r = cardio ? nearRun(g, x.legs, tracks?.(x.id)) : near(g, x); if (r > ratio) { ratio = r; best = x; } if (r === 1 && !hits.length) hits.push({ session: s.id, at: Math.min(Math.max(x.at, s.start), s.end ?? x.at) }); }
    return { state: state(hits.length > 0), ratio, value: 0, best, hits, streak: 0 };
  }
  // Los minutos se suman en segundos, para no perder ninguno por el camino.
  const unit = g.type === 'cardio' ? 60 : 1, target = (g.count ?? 1) * unit, from = weekStart(g.from), /** @type {Map<number, number>} */ weeks = new Map(), /** @type {Map<number, { session: string, at: number }>} */ hits = new Map();
  for (const s of done) {
    if (s.start < from || s.start >= end) continue;
    const mine = (of.get(s.id) ?? []).map((i) => /** @type {[string, number]} */ ([i.exercise, by.get(i.id)?.length ?? 0])).filter(([, n]) => n); if (!mine.length) continue;
    const w = weekStart(s.start), n = (weeks.get(w) ?? 0) + (g.type === 'cardio' ? (of.get(s.id) ?? []).reduce((a, i) => a + (isCardio(exercise(i.exercise)?.measure) ? totals((by.get(i.id) ?? []).map((x) => x.legs)).secs : 0), 0) : g.type === 'sessions' ? Number(mine.some(([x]) => !isCardio(exercise(x)?.measure))) : muscleSeries(mine.map(([x, k]) => [exercise(x), k]))[g.muscle ?? ''] ?? 0); weeks.set(w, n); if (n >= target && !hits.has(w)) hits.set(w, { session: s.id, at: s.start });
  }
  const week = weekStart(now), value = weeks.get(week) ?? 0; let streak = 0; for (let k = hits.has(week) ? 0 : -1; hits.has(weekStart(now, k)); k--) streak++;
  return { state: state(hits.has(week) && now < end), ratio: Math.min(1, value / target), value: unit === 1 ? value : Math.floor(value / unit), best: null, hits: [...hits.values()], streak };
}
/** «Press de banca: 70 kg × 8», «Correr: 5 km en 25:00», «3 sesiones por semana», «12 series de pecho por semana» o «150 minutos de cardio por semana». @param {Goal} g @param {Log['exercise']} exercise */
export function goalText(g, exercise) {
  if (g.type === 'mark') { const x = exercise(g.exercise ?? ''), kind = x?.measure; return `${x?.name ?? 'Ejercicio'}: ${isCardio(kind) ? runText(g, kind) : loadText({ weight: g.weight ?? null, reps: g.reps ?? null, secs: g.secs ?? null }, x?.measure ?? 'weight')}`; }
  const n = g.count ?? 1; if (g.type === 'cardio') return `${n === 1 ? '1 minuto' : `${n} minutos`} de cardio por semana`; return g.type === 'sessions' ? `${n === 1 ? '1 sesión' : `${n} sesiones`} por semana` : `${n === 1 ? '1 serie' : `${n} series`} de ${(MUSCLES[g.muscle ?? ''] ?? '').toLowerCase()} por semana`;
}
