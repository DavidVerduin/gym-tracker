/** Cómo va un ejercicio, sesión a sesión. Siempre se calcula de las series guardadas: al corregir una, cambia todo lo que sale de ella. */
import { CARDIO, distText, totals } from './cardio.js';

/** @typedef {import('./plan.js').Row} Row */
/** @typedef {import('./training.js').Session} Session */
/** Lo hecho de un ejercicio en una sesión. @typedef {{ id: string, at: number, rows: Row[] }} Day */
/** Lo que se puede mirar de un ejercicio. `row`: la serie de la que sale, si es de una sola. @typedef {{ id: string, name: string, unit: 'kg' | 'reps' | 'secs' | 'm', of: (rows: Row[]) => { value: number, row?: Row } | null }} Metric */
/** @typedef {{ id: string, at: number, value: number, row?: Row }} Point */

/** Con más repeticiones la estimación falla mucho. */
export const MAX_ESTIMATE = 12;
/** Lo que se levantaría una sola vez, en gramos, según la fórmula de Epley: peso × (1 + repeticiones ÷ 30). Nulo si no se puede estimar. @param {number | null} weight @param {number | null} reps */
export const oneRep = (weight, reps) => (!weight || !reps || reps > MAX_ESTIMATE ? null : reps === 1 ? weight : weight * (1 + reps / 30));

/** El mayor de los valores de unas series, y de cuál sale. Si empatan, la primera. @param {(r: Row) => number | null} f @returns {Metric['of']} */
const top = (f) => (rows) => { let out = null; for (const row of rows) { const value = f(row); if (value && (!out || value > out.value)) out = { value, row }; } return out; };
/** @param {(r: Row) => number} f @returns {Metric['of']} */
const sum = (f) => (rows) => { const value = rows.reduce((a, r) => a + f(r), 0); return value ? { value } : null; };
/** @type {Metric} */
const ADDED = { id: 'added', name: 'Peso añadido', unit: 'kg', of: top((r) => r.weight) };
/** Lo que suman las vueltas de cardio de una sesión. @param {'dist' | 'secs'} f @returns {Metric['of']} */
const lap = (f) => (rows) => { const value = totals(rows.map((r) => r.legs))[f]; return value ? { value } : null; };
/** @type {Metric[]} */
const MOVED = [{ id: 'dist', name: 'Distancia', unit: 'm', of: lap('dist') }, { id: 'secs', name: 'Tiempo', unit: 'secs', of: lap('secs') }];
/** @type {Record<import('./exercises.js').Measure, Metric[]>} */
const METRICS = {
  .../** @type {Record<import('./cardio.js').Cardio, Metric[]>} */ (Object.fromEntries(Object.entries(CARDIO).map(([k, c]) => [k, MOVED.filter((m) => c.fields.some((f) => f === m.id))]))),
  weight: [{ id: 'top', name: 'Peso máximo', unit: 'kg', of: top((r) => r.weight) }, { id: 'max', name: 'Repetición máxima estimada', unit: 'kg', of: top((r) => oneRep(r.weight, r.reps)) }, { id: 'volume', name: 'Volumen', unit: 'kg', of: sum((r) => (r.weight ?? 0) * (r.reps ?? 0)) }],
  reps: [{ id: 'top', name: 'Más repeticiones', unit: 'reps', of: top((r) => r.reps) }, { id: 'volume', name: 'Repeticiones en total', unit: 'reps', of: sum((r) => r.reps ?? 0) }],
  time: [{ id: 'top', name: 'Mejor tiempo', unit: 'secs', of: top((r) => r.secs) }, { id: 'volume', name: 'Tiempo en total', unit: 'secs', of: sum((r) => r.secs ?? 0) }],
};
/** Lo que se puede mirar según cómo se mida. El peso añadido, solo si alguna vez se ha puesto. @param {import('./exercises.js').Measure} measure @param {Day[]} days */
export const metricsOf = (measure, days) => (measure !== 'weight' && days.some((d) => ADDED.of(d.rows)) ? [...METRICS[measure], ADDED] : METRICS[measure]);

/** Una entrada por sesión, de la más antigua a la más nueva. Si el ejercicio sale dos veces en una, se juntan. @param {import('./training.js').Past[]} past @returns {Day[]} */
export function daysOf(past) {
  /** @type {Map<string, Day>} */
  const by = new Map(); for (const { session, rows } of past) { const d = by.get(session.id); if (d) d.rows.push(...rows); else by.set(session.id, { id: session.id, at: session.start, rows: [...rows] }); }
  return [...by.values()].sort((a, b) => a.at - b.at);
}
/** @param {Day[]} days @param {Metric} metric @returns {Point[]} */
export const pointsOf = (days, metric) => days.flatMap(({ id, at, rows }) => { const r = metric.of(rows); return r ? [{ id, at, ...r }] : []; });
/** La mejor marca. Si se ha repetido, la primera vez que se hizo. @param {Point[]} points */
export const bestOf = (points) => points.reduce((/** @type {Point | null} */ a, p) => (a && a.value >= p.value ? a : p), null);

export const PERIODS = /** @type {const} */ ([{ id: '3m', name: '3 meses', months: 3 }, { id: '1y', name: '1 año', months: 12 }, { id: 'all', name: 'Todo', months: 0 }]);
/** Desde cuándo: hace unos meses de calendario, desde el principio de ese día. Si ese mes es más corto, su último día. @param {number} months @param {number} now */
export function since(months, now) { if (!months) return 0; const d = new Date(now), last = new Date(d.getFullYear(), d.getMonth() - months + 1, 0); return new Date(last.getFullYear(), last.getMonth(), Math.min(d.getDate(), last.getDate())).getTime(); }

/** Los ejercicios que se han hecho: en cuántas sesiones, y cuándo fue la última. Las que no llegaron a hacerse no cuentan. @param {Session[]} sessions @param {{ id: string, session: string, exercise: string }[]} items @param {{ has(item: string): boolean }} done @returns {{ exercise: string, times: number, last: number }[]} */
export function doneOf(sessions, items, done) {
  const start = new Map(sessions.filter((s) => s.end).map((s) => [s.id, s.start])); /** @type {Map<string, Set<string>>} */ const by = new Map();
  for (const i of items) if (start.has(i.session) && done.has(i.id)) { const s = by.get(i.exercise); if (s) s.add(i.session); else by.set(i.exercise, new Set([i.session])); }
  return [...by].map(([exercise, s]) => ({ exercise, times: s.size, last: Math.max(...[...s].map((id) => /** @type {number} */ (start.get(id)))) })).sort((a, b) => b.last - a.last || b.times - a.times || (a.exercise < b.exercise ? -1 : 1));
}

const whole = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, useGrouping: 'always' }), fine = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3, useGrouping: 'always' });
/** «62,5 kg», «1.640 kg», «12 repeticiones» o «1 min 30 s». Lo estimado va con un solo decimal: más daría a entender una precisión que no tiene. @param {number} value @param {Metric['unit']} unit @param {boolean} [rough] */
export function valueText(value, unit, rough) {
  if (unit === 'm') return distText(value);
  if (unit === 'kg') return `${(rough ? whole : fine).format(value / 1000)} kg`; if (unit === 'reps') return `${whole.format(value)} ${value === 1 ? 'repetición' : 'repeticiones'}`;
  const h = Math.floor(value / 3600), m = Math.floor((value % 3600) / 60), s = value % 60; return [h ? `${h} h` : '', m ? `${m} min` : '', s || !value ? `${s} s` : ''].filter(Boolean).join(' ');
}
/** Marcas redondas para un eje, que abarcan todos los valores. @param {number} min @param {number} max @param {number} [n] cuántas, más o menos @param {number} [least] el paso más pequeño que tiene sentido */
export function ticks(min, max, n = 4, least = 1) {
  const raw = Math.max((max - min) / n, least), p = 10 ** Math.floor(Math.log10(raw)), step = Math.max(least, p * (/** @type {number} */ ([1, 2, 2.5, 5, 10].find((k) => k * p >= raw - 1e-9))));
  let from = Math.floor(min / step) * step, to = Math.ceil(max / step) * step; if (from === to) { from = Math.max(0, from - step); to += step; }
  return Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);
}
