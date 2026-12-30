/** En qué orden se ofrecen los ejercicios al preparar una sesión: primero los que ya has usado y después las recomendaciones. */

import { isCardio } from './cardio.js';

/** @typedef {import('./exercises.js').Exercise} Exercise */
/** @typedef {{ used: Exercise[], more: Exercise[] }} Offer */

/** Cuántas veces se ha usado cada ejercicio, y cuándo fue la última. Haberlo puesto en una sesión preparada también cuenta como usarlo. @param {import('./training.js').Session[]} sessions @param {{ session: string, exercise: string }[]} items @param {{ exercise: string }[]} todos @returns {Map<string, { times: number, last: number }>} */
export function usedOf(sessions, items, todos) {
  const start = new Map(sessions.map((s) => [s.id, s.start])), out = new Map(todos.map((t) => [t.exercise, { times: 0, last: 0 }]));
  for (const { session, exercise } of items) { const at = start.get(session), u = out.get(exercise) ?? { times: 0, last: 0 }; if (at !== undefined) out.set(exercise, { times: u.times + 1, last: Math.max(u.last, at) }); }
  return out;
}
/**
 * `used`: los usados, de más a menos veces y, si empatan, el más reciente; también los propios sin estrenar.
 * `more`: de los habituales del catálogo, uno por músculo y vuelta a empezar, siempre del menos trabajado al más trabajado.
 * @param {Exercise[]} all @param {Map<string, { times: number, last: number }>} used @param {Record<string, number>} series las de la semana, por músculo @param {string[]} muscles los que se vigilan, por importancia @param {number} [rounds] @returns {Offer}
 */
export function offer(all, used, series, muscles, rounds = 3) {
  const none = { times: 0, last: 0 }, of = (/** @type {Exercise} */ x) => used.get(x.id) ?? none, live = all.filter((x) => !x.archived);
  const mine = live.filter((x) => x.own || used.has(x.id)).sort((a, b) => of(b).times - of(a).times || of(b).last - of(a).last || a.name.localeCompare(b.name, 'es')), rest = live.filter((x) => !x.own && !used.has(x.id) && x.common && !isCardio(x.measure));
  const lists = [...muscles].sort((a, b) => (series[a] ?? 0) - (series[b] ?? 0) || muscles.indexOf(a) - muscles.indexOf(b)).map((m) => rest.filter((x) => x.muscles[0] === m).sort((a, b) => b.common - a.common || a.name.localeCompare(b.name, 'es')));
  return { used: mine, more: Array.from({ length: rounds }, (_, i) => lists.flatMap((l) => l.slice(i, i + 1))).flat() };
}
