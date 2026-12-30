/** Qué datos existen y qué valores admite cada campo. Lo usan el navegador, la APK y el servidor. */
import { CARDIO, isLegs } from './cardio.js';
import { isMuscleList, MUSCLES } from './muscles.js';
import { isPlan, MAX_REPS, MAX_SECS, MAX_SETS, MAX_WEIGHT } from './plan.js';

/** @param {unknown} v */
export function isDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= '1970-01-01' && v <= '2199-12-31';
}
export const ID = /^[A-Za-z0-9_-]{4,64}$/;
/** Los ejercicios del catálogo van en el propio programa, no en los datos de nadie. @param {string} id */
export const isCatalog = (id) => id.startsWith('c-');

/** @typedef {(v: unknown) => boolean} Check */
/** @type {(min: number, max: number) => Check} */
const int = (min, max) => (v) => Number.isSafeInteger(v) && Number(v) >= min && Number(v) <= max;
/** @type {(min: number, max: number) => Check} */
const text = (min, max) => (v) => typeof v === 'string' && v.trim().length >= min && v.length <= max;
/** @type {(...l: unknown[]) => Check} */
const one = (...l) => (v) => l.includes(v);
/** @type {(c: Check) => Check} */
const maybe = (c) => (v) => v === null || c(v);
const bool = one(true, false), moment = int(0, 1e14), order = int(0, 1e6);
const ref = (/** @type {unknown} */ v) => typeof v === 'string' && ID.test(v);
const name = text(1, 60), rest = maybe(int(0, 3600));

/**
 * `fields`: comprobación de cada campo. `required`: los que hacen falta para crear. `refs`: a qué dato apunta cada campo.
 * @type {Record<string, { fields: Record<string, Check>, required: string[], refs: Record<string, string> }>}
 */
export const SCHEMA = {
  // Ejercicio propio. `measure`: qué se apunta en cada serie o, si es de cardio, de qué tipo es. `photo`: identificador de la foto, que viaja aparte.
  exercise: {
    fields: { name, muscles: (v) => v !== '' && isMuscleList(v), secondary: isMuscleList, gear: text(0, 40), measure: one('weight', 'reps', 'time', ...Object.keys(CARDIO)), photo: maybe(ref), archived: bool },
    required: ['name', 'muscles', 'measure'], refs: {},
  },
  // Un entrenamiento. Sin `end`, sigue en marcha. `template`: la sesión preparada de la que salió.
  session: { fields: { name, start: moment, end: maybe(moment), template: maybe(ref), note: text(0, 300) }, required: ['name', 'start'], refs: { template: 'template' } },
  // Un ejercicio dentro de una sesión, con sus series previstas (`plan.js`). `rest`: descanso en segundos, solo como recordatorio.
  item: { fields: { session: ref, exercise: ref, order, rest, plan: isPlan }, required: ['session', 'exercise', 'order', 'plan'], refs: { session: 'session', exercise: 'exercise' } },
  // Una serie hecha, o una vuelta de cardio con sus tramos en `legs`. `slot`: a cuál de las previstas corresponde.
  set: {
    fields: { item: ref, slot: int(0, MAX_SETS - 1), at: moment, weight: maybe(int(0, MAX_WEIGHT)), reps: maybe(int(0, MAX_REPS)), secs: maybe(int(0, MAX_SECS)), legs: maybe(isLegs) },
    required: ['item', 'slot', 'at'], refs: { item: 'item' },
  },
  // Sesión preparada, suelta o dentro de un grupo de sesiones, y sus ejercicios.
  template: { fields: { name, program: maybe(ref), order }, required: ['name', 'order'], refs: { program: 'program' } },
  titem: { fields: { template: ref, exercise: ref, order, rest, plan: isPlan }, required: ['template', 'exercise', 'order', 'plan'], refs: { template: 'template', exercise: 'exercise' } },
  // Grupo de sesiones, por ejemplo Empuje, Tirón y Pierna. `perWeek`: cuántas se hacen a la semana.
  program: { fields: { name, order, perWeek: int(1, 14) }, required: ['name', 'order', 'perWeek'], refs: {} },
  // Meta: una marca en un ejercicio, sesiones por semana, series semanales de un músculo o minutos semanales de cardio. `dist`: en las marcas de cardio, la distancia en metros. `closed`: cuándo se dejó.
  goal: {
    fields: { type: one('mark', 'sessions', 'muscle', 'cardio'), exercise: maybe(ref), weight: maybe(int(0, MAX_WEIGHT)), reps: maybe(int(1, MAX_REPS)), secs: maybe(int(1, MAX_SECS)), dist: maybe(int(1, 1_000_000)), muscle: maybe(one(...Object.keys(MUSCLES))), count: maybe(int(1, 3000)), from: moment, due: maybe(isDate), closed: maybe(moment) },
    required: ['type', 'from'], refs: { exercise: 'exercise' },
  },
  // Uno por cuenta, con identificador fijo (PREFS_ID). `awake`: pantalla encendida en la sesión. `program`: grupo que se está siguiendo. `watch`: músculos que vigila el aviso. `target`: series semanales por músculo.
  prefs: { fields: { theme: text(1, 20), awake: bool, program: maybe(ref), watch: isMuscleList, target: int(1, 50) }, required: [], refs: { program: 'program' } },
};
export const PREFS_ID = 'preferencias';
