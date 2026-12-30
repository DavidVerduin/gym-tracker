/** Cómo están planteadas las semanas, las hechas o las de un grupo. Da observaciones con sus datos y nunca una nota: una nota no se sabría explicar. */
import { isCardio } from './cardio.js';
import { bestOf, daysOf, metricsOf, pointsOf } from './progress.js';
import { muscleSeries, seriesBetween } from './week.js';

/** @typedef {{ name: string, muscles: string[], secondary: string[], measure?: string }} Worked */
/** Un día de entrenamiento: series de cada ejercicio. @typedef {[Worked | null, number][]} Day */
/** Media de una semana. `days`: cuántos días se trabaja. @typedef {{ m: string, series: number, days: number }} Load */
/** `weeks`: de cuántas semanas sale la media. `push` y `pull`: series de empujar y de tirar. @typedef {{ weeks: number, muscles: Load[], push: number, pull: number }} Mean */
/** `idle`: semanas del periodo sin entrenar, que no cuentan. `to`: primer momento que ya no entra. @typedef {Mean & { ready: true, idle: number, from: number, to: number }} Lately */
/** Aún no se puede decir nada. `left`: días que faltan; con 0 sí ha pasado el tiempo, pero casi no se ha entrenado. @typedef {{ ready: false, left: number }} Early */
/** @typedef {{ id: 'none' | 'low' | 'oneday', muscles: Load[] } | { id: 'balance', more: 'push' | 'pull' }} Note */

/** Series de cada músculo por semana mientras no se elija otra cosa. La pantalla explica de dónde sale. */
export const TARGET = 10;
const WEEKS = 4, PUSH = ['chest', 'shoulders', 'triceps'], BACK = ['lats', 'middle-back', 'biceps'], PULL = [...BACK, 'traps'];
/** Si se empuja o se tira. El catálogo no lo dice: sale de los músculos. El hombro posterior tira aunque sea hombro, y ahí manda el nombre. @param {Worked} x @returns {'push' | 'pull' | null} */
export function sideOf({ name, muscles, secondary }) {
  const has = (/** @type {string[]} */ l, /** @type {string[]} */ of) => l.some((m) => of.includes(m));
  if (has(muscles, PULL)) return 'pull'; if (!has(muscles, PUSH)) return null;
  return !has(muscles, ['chest', 'triceps']) && (/pájaro|rotación externa|remo|face pull/i.test(name) || (has(secondary, BACK) && !has(secondary, ['chest', 'triceps']))) ? 'pull' : 'push';
}
const round = (/** @type {number} */ n) => Math.round(n * 10) / 10;
/** @param {Day[]} days @param {number} weeks @returns {Mean} */
function mean(days, weeks) {
  const all = muscleSeries(days.flat()), each = days.map((d) => muscleSeries(d)), side = (/** @type {string} */ s) => round(days.flat().reduce((a, [x, n]) => a + (x && !isCardio(x.measure) && sideOf(x) === s ? n : 0), 0) / weeks);
  // Un día cuenta para un músculo si al menos llega a una serie entera: media de paso no es trabajarlo.
  return { weeks, push: side('push'), pull: side('pull'), muscles: Object.entries(all).map(([m, n]) => ({ m, series: round(n / weeks), days: round(Math.min(7, each.filter((d) => (d[m] ?? 0) >= 1).length / weeks)) })).sort((a, b) => b.series - a.series || (a.m < b.m ? -1 : 1)) };
}
/**
 * Las últimas semanas, cuatro como mucho. Van de siete en siete días hacia atrás desde hoy, o desde ayer si hoy aún no se ha entrenado: así todas están completas.
 * @param {{ sessions: import('./training.js').Session[], items: import('./training.js').Item[], sets: import('./plan.js').Done[], exercise: (id: string) => Worked | null, now: number }} log @returns {Lately | Early}
 */
export function lately({ sessions, items, sets, exercise, now }) {
  const d = new Date(now), day = (/** @type {number} */ n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime(), some = new Set(sets.map((s) => s.item)), real = new Set(items.filter((i) => some.has(i.id) && !isCardio(exercise(i.exercise)?.measure)).map((i) => i.session)); // un día solo de cardio no es un día de pesas
  const done = sessions.filter((s) => s.end && real.has(s.id)), first = done.reduce((a, s) => Math.min(a, s.start), Infinity), end = done.some((s) => s.start >= day(0)) ? 1 : 0;
  let left = 0; while (left < 14 && first >= day(end - 13 + left)) left++; if (left) return { ready: false, left };
  let whole = 2; while (whole < WEEKS && first < day(end - 7 * whole - 6)) whole++;
  const inside = done.filter((s) => s.start >= day(end - 7 * whole) && s.start < day(end)), ids = new Set(inside.map((s) => s.id)), mine = items.filter((i) => ids.has(i.session) && !isCardio(exercise(i.exercise)?.measure)), its = new Set(mine.map((i) => i.id)), marks = sets.filter((s) => its.has(s.item));
  const by = Array.from({ length: 7 * whole }, (_, k) => /** @type {Day} */ ([...seriesBetween(inside, mine, marks, day(end - k - 1), day(end - k))].map(([x, n]) => [exercise(x), n])));
  const weeks = Array.from({ length: whole }, (_, k) => by.slice(7 * k, 7 * k + 7).some((l) => l.length)).filter(Boolean).length; if (weeks < 2) return { ready: false, left: 0 };
  return { ready: true, idle: whole - weeks, from: day(end - 7 * whole), to: day(end), ...mean(by.filter((l) => l.length), weeks) };
}
/** La semana de un grupo, tal como está preparado. Si tiene más o menos sesiones de las que se hacen a la semana, la media de una vuelta. @param {Day[]} days una por sesión @param {number} perWeek @returns {Mean | null} */
export function planned(days, perWeek) { const l = days.filter((d) => d.length); return l.length ? mean(l, l.length / perWeek) : null; }

/** Qué llama la atención de una semana. @param {Mean} w @param {{ target: number, watch: string[] }} want @returns {Note[]} */
export function observe({ muscles, push, pull }, { target, watch }) {
  const mine = watch.map((m) => muscles.find((x) => x.m === m) ?? { m, series: 0, days: 0 }), pick = (/** @type {'none' | 'low' | 'oneday'} */ id, /** @type {(x: Load) => boolean} */ on) => { const l = mine.filter(on); return l.length ? [{ id, muscles: l }] : []; }, [a, b] = [Math.max(push, pull), Math.min(push, pull)];
  return [
    ...pick('none', (x) => !x.series), ...pick('low', (x) => x.series > 0 && x.series < target).map((n) => ({ ...n, muscles: [...n.muscles].sort((x, y) => x.series - y.series) })),
    ...(a >= 1.5 * b && a - b >= 4 ? [{ id: /** @type {const} */ ('balance'), more: /** @type {'push' | 'pull'} */ (push > pull ? 'push' : 'pull') }] : []),
    ...pick('oneday', (x) => x.series >= target && x.days <= 1),
  ];
}
/**
 * Los ejercicios que se siguen haciendo y no mejoran en nada: ni en peso, ni en repeticiones, ni en volumen. Hace falta que hayan pasado tres semanas y tres sesiones desde la última mejora.
 * @template {{ measure: import('./exercises.js').Measure, past: import('./training.js').Past[] }} T @param {T[]} list @param {number} now @returns {(T & { since: number, times: number, best: import('./progress.js').Point, metric: import('./progress.js').Metric })[]}
 */
export function stalled(list, now) {
  const d = new Date(now), ago = (/** @type {number} */ ms, /** @type {number} */ n) => { const x = new Date(ms); return new Date(x.getFullYear(), x.getMonth(), x.getDate() - n).getTime(); };
  return list.flatMap((x) => {
    if (isCardio(x.measure)) return []; // repetir el mismo paseo no es estancarse
    const days = daysOf(x.past), last = days.at(-1); if (!last || last.at < ago(d.getTime(), 7 * WEEKS)) return [];
    const all = metricsOf(x.measure, days).flatMap((metric) => { const best = bestOf(pointsOf(days, metric)); return best ? [{ metric, best }] : []; }), since = Math.max(...all.map((m) => m.best.at)), times = days.filter((y) => y.at > since).length;
    return all.length && times >= 3 && since < ago(last.at, 20) ? [{ ...x, since, times, ...all[0] }] : [];
  }).sort((a, b) => a.since - b.since);
}
