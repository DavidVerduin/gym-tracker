/** Las sesiones preparadas y qué hay que guardar al cambiarlas. Son datos aparte de las hechas: tocar una no cambia ningún entrenamiento anterior. */

/** @typedef {import('../client/engine.js').Change} Change */
/** @typedef {{ id: string, name: string, program?: string | null, order: number }} Template */
/** Un ejercicio de una sesión preparada. @typedef {{ id: string, template: string, exercise: string, order: number, rest?: number | null, plan: string }} Todo */

/**
 * Lo que toca hacer de un ejercicio preparado: lo que se puso en él o, si después se ha entrenado con esta misma sesión, lo de esa vez.
 * Solo cuenta la misma: así un día pesado y otro ligero del mismo ejercicio no se pisan.
 * @param {Todo} todo @param {number} edited cuándo se cambió por última vez @param {import('./training.js').Past[]} past
 */
export function planNow(todo, edited, past) { const p = past.find((x) => x.session.template === todo.template); return p && p.session.start > edited ? p.plan : todo.plan; }
/** @param {string} template @param {{ exercise: string, plan: string, rest?: number | null }[]} list @param {number} order a partir de qué puesto @returns {Change[]} */
export const put = (template, list, order) => list.map(({ exercise, plan, rest }, i) => ({ do: 'create', entity: 'titem', fields: { template, exercise, order: order + i, plan, ...(rest == null ? {} : { rest }) } }));
/** Borra una sesión preparada con sus ejercicios. @param {string} template @param {Todo[]} todos @returns {Change[]} */
export const discard = (template, todos) => [...todos.filter((t) => t.template === template).map((t) => t.id), template].map((id) => ({ do: 'delete', id }));
