/** Cómo se escribe y se lee lo que se levanta. Los pesos se guardan en gramos enteros: 57,5 kg son 57500. */
import { isCardio, isKnown, lapsText } from './cardio.js';
import { MAX_REPS, MAX_SECS, MAX_WEIGHT } from './plan.js';

/** @typedef {import('./plan.js').Load} Load */
/** @typedef {'weight' | 'reps' | 'secs'} Field */
/** @typedef {import('./exercises.js').Measure} Measure */

/** @param {number} g */
export const kg = (g) => String(g / 1000).replace('.', ',');
const times = (/** @type {number} */ n) => (n === 1 ? '1 repetición' : `${n} repeticiones`);
/** «60 kg × 10», «45 s» o «12 repeticiones», con el peso añadido si lo hay. En el cardio, una vuelta. @param {Load} l @param {Measure} measure */
export function loadText({ weight, reps, secs, legs }, measure) {
  if (isCardio(measure)) return lapsText([legs], measure);
  if (measure === 'weight') return weight === null ? (reps === null ? 'Sin apuntar' : times(reps)) : reps === null ? `${kg(weight)} kg` : `${kg(weight)} kg × ${reps}`;
  const main = measure === 'time' ? (secs === null ? 'Sin apuntar' : `${secs} s`) : reps === null ? 'Sin apuntar' : times(reps);
  return weight ? `${main} con ${kg(weight)} kg` : main;
}
/** Si tiene lo que hace falta para darla por hecha con un toque. @param {Load} l @param {Measure} measure */
export const isReady = (l, measure) => (isCardio(measure) ? isKnown(l.legs) : measure === 'time' ? l.secs !== null : l.reps !== null && (measure !== 'weight' || l.weight !== null));
/** Varias series seguidas, sin repetir el peso: «60 kg × 10, 10, 8 · 62,5 kg × 6». @param {Load[]} l @param {Measure} measure */
export function setsText(l, measure) {
  if (isCardio(measure)) return lapsText(l.map((s) => s.legs), measure);
  /** @type {{ weight: number | null, n: (number | string)[] }[]} */
  const groups = [];
  for (const s of l) { const n = (measure === 'time' ? s.secs : s.reps) ?? '?', g = groups.at(-1); if (g && g.weight === s.weight) g.n.push(n); else groups.push({ weight: s.weight, n: [n] }); }
  return groups.map(({ weight, n }) => { const many = n.join(', '); return measure === 'weight' && weight !== null ? `${kg(weight)} kg × ${many}` : `${many} ${measure === 'time' ? 's' : n.length === 1 && n[0] === 1 ? 'repetición' : 'repeticiones'}${weight ? ` con ${kg(weight)} kg` : ''}`; }).join(' · ');
}
/** Lo que se escribe a mano: «57,5» o «57.5», y «1:30» en los tiempos. Vacío es null, y lo que no se entiende o es imposible, undefined. @param {string} text @param {Field | 'rest' | 'count' | 'mins'} field @returns {number | null | undefined} */
export function readValue(text, field) {
  const t = text.trim(); if (!t) return null;
  const m = field === 'secs' || field === 'rest' ? /^(\d{1,3}):([0-5]\d)$/.exec(t) : null, max = { weight: MAX_WEIGHT, reps: MAX_REPS, secs: MAX_SECS, rest: 3600, count: 200, mins: 3000 }[field];
  if (!m && !(field === 'weight' ? /^\d{1,4}([.,]\d{1,3})?$/ : /^\d{1,5}$/).test(t)) return undefined;
  const n = m ? Number(m[1]) * 60 + Number(m[2]) : field === 'weight' ? Math.round(Number(t.replace(',', '.')) * 1000) : Number(t);
  return n <= max ? n : undefined;
}
/** @param {number | null | undefined} n @param {Field | 'rest' | 'count' | 'mins'} field */
export const showValue = (n, field) => (n === null || n === undefined ? '' : field === 'weight' ? kg(n) : String(n));
/** Cuánto cambia cada toque en «+». Las mancuernas van de 2 en 2 y las placas de las máquinas, de 5 en 5. @param {Field | 'rest'} field @param {string} gear */
export const stepOf = (field, gear) => (field === 'reps' ? 1 : field === 'secs' ? 5 : field === 'rest' ? 15 : gear === 'mancuernas' ? 2000 : gear === 'maquina' || gear === 'polea' ? 5000 : 2500);
