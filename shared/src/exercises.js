/** Los ejercicios que se pueden hacer: los del catálogo y los propios, con la misma forma. */
import { CARDIO, isCardio } from './cardio.js';
import { ROWS } from './catalog.js';
import { MUSCLES, muscleList } from './muscles.js';

/** @typedef {'weight' | 'reps' | 'time' | import('./cardio.js').Cardio} Measure Qué se apunta en cada serie: peso y repeticiones, solo repeticiones, o segundos. En el cardio, de qué tipo es. */
/** @typedef {{ id: string, name: string, muscles: string[], secondary: string[], gear: string, measure: Measure, photo: string | null, own: boolean, common: number, archived: boolean }} Exercise `common`: 1 si es de los habituales, 2 si es de los básicos */

/** @type {Record<Measure, string>} */
export const MEASURES = { weight: 'Peso y repeticiones', reps: 'Solo repeticiones', time: 'Tiempo', .../** @type {Record<import('./cardio.js').Cardio, string>} */ (Object.fromEntries(Object.entries(CARDIO).map(([k, c]) => [k, `Cardio · ${c.name}`]))) };
/** @type {Record<string, string>} */
export const GEAR = { barra: 'Barra', 'barra-z': 'Barra Z', mancuernas: 'Mancuernas', polea: 'Polea', maquina: 'Máquina', kettlebell: 'Kettlebell', goma: 'Goma', balon: 'Balón medicinal', fitball: 'Fitball', nada: 'Sin material', otro: 'Otro material' };
/** Otras formas de llamar a cada músculo al buscar. @type {Record<string, string>} */
const ALSO = {
  chest: 'pectoral', shoulders: 'deltoides', triceps: 'brazo', lats: 'espalda', 'middle-back': 'espalda', traps: 'espalda', biceps: 'brazo', forearms: 'brazo muñeca', neck: 'cervical', quadriceps: 'pierna', hamstrings: 'pierna femoral', glutes: 'pierna culo',
  calves: 'pierna pantorrilla', adductors: 'pierna', abductors: 'pierna', abdominals: 'abdomen core', 'lower-back': 'espalda',
};

/** @type {Record<string, Measure>} */
const M = { p: 'weight', r: 'reps', t: 'time', c: 'treadmill', f: 'outdoor', b: 'cycling', e: 'bike', l: 'elliptical', m: 'rowing', n: 'swimming', s: 'skating', o: 'other' };
/** @type {Exercise[]} */
export const CATALOG = ROWS.split('\n').map((l) => {
  const [id, name, muscles, secondary, gear, m] = l.split('|');
  return { id, name, muscles: muscleList(muscles), secondary: muscleList(secondary), gear, measure: M[m[0]], photo: id, own: false, common: m.length - 1, archived: false };
});
/** Un ejercicio propio, tal como lo enseña la interfaz. @param {any} r @returns {Exercise} */
export const fromOwn = (r) => ({ id: r.id, name: r.name, muscles: muscleList(r.muscles), secondary: muscleList(r.secondary), gear: r.gear ?? '', measure: r.measure, photo: r.photo ?? null, own: true, common: 0, archived: Boolean(r.archived) });

/** Sin tildes ni mayúsculas. @param {string} t */
export const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** @type {WeakMap<Exercise, { name: string, all: string }>} */
const index = new WeakMap();
/** @param {Exercise} x */
function words(x) {
  let w = index.get(x);
  if (!w) {
    const name = plain(x.name);
    // El identificador lleva el nombre en inglés: así «bench press» también encuentra.
    w = { name, all: [name, ...(isCardio(x.measure) ? [plain(MEASURES[x.measure])] : x.muscles.map((m) => plain(`${MUSCLES[m]} ${ALSO[m]}`))), plain(GEAR[x.gear] ?? x.gear), x.own ? '' : x.id.slice(2).replaceAll('-', ' ')].join(' ') };
    index.set(x, w);
  }
  return w;
}
/** Palabras que no ayudan a encontrar nada. */
const SKIP = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'en', 'al', 'a', 'y', 'para']);

/**
 * Los que contienen todas las palabras en el nombre, los músculos o el material. Primero los propios y los que mejor encajan.
 * @template {Exercise} T @param {T[]} list @param {string} query @param {string} [muscle] solo los que lo trabajan como principal o, con `cardio`, los de cardio, que no cuentan para ningún músculo @returns {T[]}
 */
export function search(list, query, muscle = '') {
  const q = plain(query).split(/[^a-z0-9/]+/).filter((x) => x && !SKIP.has(x)).map((x) => (x.length > 3 ? x.replace(/s$/, '') : x)), first = q.join(' ');
  /** @type {{ x: T, score: number }[]} */
  const out = [];
  for (const x of list) {
    if (x.archived || (muscle && (isCardio(x.measure) ? muscle !== 'cardio' : !x.muscles.includes(muscle)))) continue;
    const w = words(x);
    if (!q.every((t) => w.all.includes(t))) continue;
    out.push({ x, score: (x.own ? 8 : 0) + (q.length && q.every((t) => w.name.includes(t)) ? 4 : 0) + x.common + (first && w.name.startsWith(first) ? 0.5 : 0) });
  }
  return out.sort((a, b) => b.score - a.score || (q.length ? a.x.name.length - b.x.name.length : 0) || a.x.name.localeCompare(b.x.name, 'es')).map((r) => r.x);
}
