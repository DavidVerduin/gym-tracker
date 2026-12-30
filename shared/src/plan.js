/**
 * Series de un ejercicio dentro de una sesión. Lo previsto va junto en un texto del ejercicio (`plan`); cada serie hecha es un dato aparte.
 * Por eso dos dispositivos que apuntan a la vez no se pisan: cada uno crea la suya y se conservan las dos.
 */
import { encodeLegs, emptyLeg, isLegs } from './cardio.js';

/** Peso en gramos, repeticiones y segundos. Lo que no se usa es null. `legs`: en el cardio, los tramos de esa vuelta (`cardio.js`), que van en lugar de lo demás. @typedef {{ weight: number | null, reps: number | null, secs: number | null, legs?: string | null }} Load */
/** @typedef {Load & { id: string, item: string, slot: number, at: number }} Done */
/** @typedef {Load & { slot: number, id: string | null, at: number | null }} Row serie que se enseña: hecha si tiene `id` */

export const MAX_SETS = 30, MAX_WEIGHT = 1_000_000, MAX_REPS = 999, MAX_SECS = 36_000;
const LIMITS = [MAX_WEIGHT, MAX_REPS, MAX_SECS], PART = /^(0|[1-9]\d*)?$/;
/** Una vuelta en la que aún no se ha puesto nada. */
export const NO_LEGS = encodeLegs([emptyLeg()]);
/** Lo que se prevé o se hizo en una serie, sin nada más. @param {Load} l @returns {Load} */
export const loadOf = ({ weight, reps, secs, legs }) => (legs ? { weight: null, reps: null, secs: null, legs } : { weight: weight ?? null, reps: reps ?? null, secs: secs ?? null });

/** «60000:10:;60000:8:» son dos series de 60 kg, de 10 y de 8. En el cardio, cada parte son los tramos de una vuelta. @param {Load[]} l */
export const encodePlan = (l) => { const cardio = l.some((s) => s.legs); return l.map((s) => (cardio ? s.legs || NO_LEGS : [s.weight, s.reps, s.secs].map((n) => n ?? '').join(':'))).join(';'); };
/** Si un plan es de cardio. @param {string} t */
export const isLaps = (t) => !t.includes(':');
/** @param {string} t @returns {Load[]} */
export const decodePlan = (t) => t.split(';').map((s) => { if (isLaps(t)) return loadOf({ weight: null, reps: null, secs: null, legs: s }); const [weight, reps, secs] = s.split(':').map((n) => (n === '' ? null : Number(n))); return { weight, reps, secs }; });
/** @param {unknown} v */
export function isPlan(v) {
  if (typeof v !== 'string' || v.length > 10_000) return false;
  const sets = v.split(';'); if (isLaps(v)) return sets.length <= MAX_SETS && sets.every(isLegs);
  return sets.length <= MAX_SETS && v.length <= 1000 && sets.every((s) => { const p = s.split(':'); return p.length === 3 && p.every((n, i) => PART.test(n) && Number(n) <= LIMITS[i]); });
}

/**
 * Las series en orden: en cada hueco previsto, lo que se hizo en él o, si aún no se ha hecho, lo previsto. Lo hecho nunca se esconde, aunque sobre.
 * @param {{ plan: string }} item @param {Done[]} sets las hechas de ese ejercicio @returns {Row[]}
 */
export function rowsOf(item, sets) {
  const plan = decodePlan(item.plan), done = [...sets].sort((a, b) => a.slot - b.slot || a.at - b.at || (a.id < b.id ? -1 : 1));
  /** @type {Row[]} */
  const out = [];
  for (let slot = 0; slot < plan.length || slot <= (done.at(-1)?.slot ?? -1); slot++) {
    const here = done.filter((s) => s.slot === slot);
    if (here.length) for (const s of here) out.push({ slot, id: s.id, at: s.at, ...loadOf(s) });
    else if (plan[slot]) out.push({ slot, id: null, at: null, ...plan[slot] });
  }
  return out;
}
