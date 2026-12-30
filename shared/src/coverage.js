/** Qué músculos se trabajan en una semana, contando lo hecho, la sesión que se prepara y las que quedan del grupo. */
import { MUSCLES } from './muscles.js';
import { doneInWeek, upcoming } from './program.js';
import { muscleSeries, seriesBetween, weekStart } from './week.js';

/** @typedef {import('./prepared.js').Template} Template */
/** @typedef {import('./training.js').Session} Session */
/** @typedef {{ muscles: string[], secondary: string[], measure?: string }} Worked */
/** Series de un músculo. `here`: en la sesión que se prepara. `done`: ya hechas. `ahead`: las de otros días de esta semana. `total`: todas las de la semana. @typedef {{ m: string, here: number, done: number, ahead: number, total: number }} Muscle */

/** Las del grupo que aún se harán esta semana. No cuenta las que ya no caben en los días que quedan: el domingo no se da por hecho lo de tres días. @param {Template[]} templates @param {Session[]} sessions @param {number} perWeek @param {number} now */
export function restOfWeek(templates, sessions, perWeek, now) {
  const d = new Date(now), today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), days = Math.round((weekStart(now, 1) - today) / 86_400_000); // al cambiar la hora hay días de 23 y de 25 horas
  const ids = new Set(templates.map((t) => t.id)), already = sessions.filter((s) => s.end && s.start >= today && s.template && ids.has(s.template)).length;
  return upcoming(templates, sessions, Math.max(0, Math.min(perWeek - doneInWeek(templates, sessions, now), days * Math.ceil(perWeek / 7) - already)));
}
/**
 * La semana de cada músculo mientras se prepara la sesión `id`, que cuenta aunque no sea la que toca.
 * @param {{ id: string, planned: (template: string) => [Worked, number][], templates: Template[], perWeek: number, sessions: Session[], items: import('./training.js').Item[], sets: import('./plan.js').Done[], exercise: (id: string) => Worked | null, now: number }} w @returns {Muscle[]}
 */
export function coverage({ id, planned, templates, perWeek, sessions, items, sets, exercise, now }) {
  const from = weekStart(now), to = weekStart(now, 1), rest = restOfWeek(templates, sessions, perWeek, now), at = rest.findIndex((t) => t.id === id), others = rest.filter((_, i) => i !== at);
  // La que está en marcha cuenta entera como pendiente: lo que ya se ha apuntado en ella no se suma otra vez.
  const counted = sessions.filter((s) => s.end || !s.template || (s.template !== id && !rest.some((t) => t.id === s.template)));
  // Si ya se ha hecho esta semana y no vuelve a tocar, lo que se cambia es para la próxima.
  const later = at < 0 && sessions.some((s) => s.end && s.template === id && s.start >= from && s.start < to);
  const here = muscleSeries(planned(id)), done = muscleSeries([...seriesBetween(counted, items, sets, from, to)].map(([x, n]) => [exercise(x), n])), ahead = muscleSeries(others.flatMap((t) => planned(t.id)));
  return Object.keys(MUSCLES).map((m) => { const h = here[m] ?? 0, d = done[m] ?? 0, a = ahead[m] ?? 0; return { m, here: h, done: d, ahead: a, total: d + a + (later ? 0 : h) }; });
}
/** Los vigilados que se quedan sin una sola serie, ni siquiera de paso. @param {Muscle[]} week @param {string[]} watch */
export const missing = (week, watch) => watch.filter((m) => week.some((x) => x.m === m && !x.here && !x.total));
