/** Grupos de sesiones preparadas que se repiten en orden, por ejemplo Empuje, Tirón y Pierna. */
import { encodePlan } from './plan.js';
import { discard, put } from './prepared.js';
import { weekStart } from './week.js';

/** @typedef {import('../client/engine.js').Change} Change */
/** @typedef {import('./prepared.js').Template} Template */
/** @typedef {import('./training.js').Session} Session */
/** @typedef {import('./training.js').Card} Card */
/** `perWeek`: cuántas sesiones se hacen a la semana, que pueden ser más o menos de las que tiene. @typedef {{ id: string, name: string, order: number, perWeek: number }} Program */

export const MAX_WEEK = 14;
const mine = (/** @type {Template[]} */ templates, /** @type {Session[]} */ sessions) => { const ids = new Set(templates.map((t) => t.id)); return sessions.filter((s) => s.end && s.template && ids.has(s.template)); };
/**
 * Las próximas sesiones que tocan. Va por vueltas, no por días: toca la primera que falte en la vuelta actual.
 * Así, hacer otra o saltarse una semana no descoloca nada: la que quedó pendiente sigue siendo la siguiente.
 * @param {Template[]} templates las del grupo, en orden @param {Session[]} sessions @param {number} n @returns {Template[]}
 */
export function upcoming(templates, sessions, n) {
  const done = new Set(), mark = (/** @type {string} */ id) => { done.add(id); if (done.size === templates.length) done.clear(); };
  for (const s of mine(templates, sessions).sort((a, b) => a.start - b.start)) mark(/** @type {string} */ (s.template));
  return templates.length ? Array.from({ length: n }, () => { const t = /** @type {Template} */ (templates.find((x) => !done.has(x.id))); mark(t.id); return t; }) : [];
}
/** Cuántas del grupo se han hecho en la semana de ese momento. @param {Template[]} templates @param {Session[]} sessions @param {number} now */
export const doneInWeek = (templates, sessions, now) => mine(templates, sessions).filter((s) => s.start >= weekStart(now) && s.start < weekStart(now, 1)).length;

/** Una sesión preparada a partir de los ejercicios de otra, preparada o ya hecha. @param {string} id @param {{ name: string, program?: string | null, order: number }} fields @param {Card[]} cards @returns {Change[]} */
export const templateFrom = (id, { name, program, order }, cards) => [{ do: 'create', entity: 'template', id, fields: { name, order, ...(program ? { program } : {}) } }, ...put(id, cards.map(({ item: { exercise, rest }, rows }) => ({ exercise, rest, plan: encodePlan(rows) })), 0)];
/** Borra un grupo con sus sesiones preparadas. Las que se hicieron con él se quedan. @param {string} id @param {Template[]} templates @param {import('./prepared.js').Todo[]} todos @returns {Change[]} */
export const discardProgram = (id, templates, todos) => [...templates.filter((t) => t.program === id).flatMap((t) => discard(t.id, todos)), { do: 'delete', id }];
