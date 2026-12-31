/** Sesiones que se apuntan o se corrigen después de hechas: cuándo fueron. Las horas son las del dispositivo. */
import { IDLE } from './training.js';

/** @typedef {import('./training.js').Session} Session */
/** Lo que se escribe: «2026-12-29», «19:00» y minutos, o nada si no se sabe cuánto duró. @typedef {{ day: string, hour: string, length: string }} Form */
/** Cuándo fue. Si no se sabe cuánto duró, `end` es igual que `start`. @typedef {{ start: number, end: number }} When */

const MINUTE = 60_000, two = (/** @type {number} */ n) => String(n).padStart(2, '0');
/** Lo más larga que puede ser una sesión. */
export const MAX_LENGTH = 24 * 60 * MINUTE;
/** @param {number} ms */
export const dayOf = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
/** @param {number} ms */
export const hourOf = (ms) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
/** Nulo si no se entiende. Un día anterior al 2000 es alguien a medio escribir el año. @param {string} day @param {string} hour */
export function momentOf(day, hour) {
  const d = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day), h = /^(\d\d):(\d\d)/.exec(hour); if (!d || !h || Number(d[1]) < 2000) return null;
  return new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(h[1]), Number(h[2])).getTime();
}
/** «75» o «1:15» son setenta y cinco minutos. Vacío o cero, que no se sabe: 0. Lo que no se entiende, nulo. @param {string} text */
export function lengthOf(text) {
  const t = text.trim(), m = /^(?:(\d{1,2}):([0-5]\d)|(\d{1,4}))$/.exec(t); if (!t) return 0; if (!m) return null;
  const ms = (m[3] ? Number(m[3]) : Number(m[1]) * 60 + Number(m[2])) * MINUTE; return ms <= MAX_LENGTH ? ms : null;
}
/** Lo que se enseña para cambiarlo. @param {When} w @returns {Form} */
export const formOf = ({ start, end }) => ({ day: dayOf(start), hour: hourOf(start), length: end > start ? String(Math.floor((end - start) / MINUTE)) : '' });
/** Cuándo fue según lo escrito, o qué está mal. Lo que no se ha tocado se conserva hasta el segundo. @param {Form} form @param {When} old @param {number} now @returns {When | string} */
export function whenOf(form, old, now) {
  const was = formOf(old), start = form.day === was.day && form.hour === was.hour ? old.start : momentOf(form.day, form.hour), length = form.length === was.length ? old.end - old.start : lengthOf(form.length);
  if (start === null) return 'Pon el día y la hora'; if (length === null) return 'Pon la duración en minutos, hasta 24 horas';
  if (start > now) return 'Ese momento aún no ha llegado'; if (start + length > now) return 'Con esa duración terminaría más tarde de ahora';
  return { start, end: start + length };
}
/** Lo que viene puesto: ayer, hacia la hora de la última sesión. @param {Session[]} sessions @param {number} now @returns {When} */
export function suggested(sessions, now) {
  const last = new Date(Math.max(0, ...sessions.map((s) => s.start))), d = new Date(now), known = sessions.length > 0;
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, known ? last.getHours() : 18, known ? Math.floor(last.getMinutes() / 15) * 15 : 0).getTime(); return { start, end: start };
}
/** Cuándo fue algo de lo que solo se sabe cuánto duró. Sin decir cuándo, acaba de terminar; si se dice sin duración, vale la suya, sin pasarse de ahora. @param {When | null} when @param {{ secs: number, noSecs: number }} took lo que suma, y a cuántas partes les falta el tiempo @param {number} now @returns {When} */
export function endingAt(when, { secs, noSecs }, now) {
  const ms = noSecs ? 0 : Math.min(MAX_LENGTH, secs * 1000); if (!when) return { start: now - ms, end: now };
  return when.end > when.start ? when : { start: when.start, end: Math.min(Math.max(now, when.start), when.start + ms) };
}
/** Solo la que se acaba de terminar se puede volver a poner en marcha: con una de otro día, contaría todo el tiempo que ha pasado. @param {Session} s @param {number} now */
export const canReopen = (s, now) => !!s.end && now - s.end <= IDLE;
/** Las terminadas, de la más nueva a la más antigua. @param {Session[]} sessions */
export const finished = (sessions) => sessions.filter((s) => s.end).sort((a, b) => b.start - a.start || (a.id < b.id ? -1 : 1));
