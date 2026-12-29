/** Cómo se escribe y se lee lo que se levanta. Los pesos se guardan en gramos enteros: 57,5 kg son 57500. */
/** @typedef {import('./plan.js').Load} Load */
/** @typedef {import('./exercises.js').Measure} Measure */

/** @param {number} g */
export const kg = (g) => String(g / 1000).replace('.', ',');
const times = (/** @type {number} */ n) => (n === 1 ? '1 repetición' : `${n} repeticiones`);
/** «60 kg × 10», «45 s» o «12 repeticiones», con el peso añadido si lo hay. @param {Load} l @param {Measure} measure */
export function loadText({ weight, reps, secs }, measure) {
  if (measure === 'weight') return weight === null ? (reps === null ? 'Sin apuntar' : times(reps)) : reps === null ? `${kg(weight)} kg` : `${kg(weight)} kg × ${reps}`;
  const main = measure === 'time' ? (secs === null ? 'Sin apuntar' : `${secs} s`) : reps === null ? 'Sin apuntar' : times(reps);
  return weight ? `${main} con ${kg(weight)} kg` : main;
}
/** Si tiene lo que hace falta para darla por hecha con un toque. @param {Load} l @param {Measure} measure */
export const isReady = (l, measure) => (measure === 'time' ? l.secs !== null : l.reps !== null && (measure !== 'weight' || l.weight !== null));
