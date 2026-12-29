import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BODY } from '../../frontend/src/app/ui/body-shapes.ts';
import { coverage, missing, restOfWeek } from '../src/coverage.js';
import { isMuscleList, MAIN, MUSCLES, watched } from '../src/muscles.js';
import { muscleSeries, seriesBetween, weekStart } from '../src/week.js';

process.env.TZ = 'Europe/Madrid'; const at = (/** @type {number[]} */ ...d) => new Date(...d).getTime(), MON = at(2026, 5, 15, 18), HOUR = 3_600_000;
const T = ['empuje', 'tiron', 'pierna'].map((id, order) => ({ id, name: id, order, program: 'ppl' })), x = (/** @type {string[]} */ muscles, /** @type {string[]} */ secondary = []) => ({ muscles, secondary });
/** Lo que se hace en cada una: con las tres se trabajan todos los vigilados. */
const PLAN = { empuje: [[x(['chest'], ['triceps', 'shoulders']), 4], [x(['shoulders']), 3]], tiron: [[x(['lats'], ['biceps', 'middle-back']), 4]], pierna: [[x(['quadriceps'], ['glutes', 'hamstrings', 'calves']), 4], [x(['abdominals']), 3]], suelta: [[x(['neck']), 2]], vacia: [] };
const planned = (/** @type {string} */ id) => /** @type {any} */ (PLAN)[id];
/** Una letra por día desde el lunes: las sesiones de esa inicial, hechas enteras. */
function week(/** @type {string} */ days, /** @type {number} */ now, /** @type {any} */ o = {}) {
  const sessions = [...days].flatMap((c, i) => (c === '-' ? [] : [{ id: `s${i}`, name: c, start: at(2026, 5, 15 + i, 18), end: at(2026, 5, 15 + i, 19), template: T.find((t) => t.id[0] === c)?.id ?? null }]));
  const items = sessions.flatMap((s) => planned(s.template ?? 'vacia').map((/** @type {any} */ _, /** @type {number} */ i) => ({ id: `${s.id}-${i}`, session: s.id, exercise: `${s.template}/${i}`, order: i }))), sets = items.flatMap((i) => { const [t, k] = i.exercise.split('/'); return Array.from({ length: planned(t)[+k][1] }, (_, slot) => ({ id: `${i.id}-${slot}`, item: i.id, slot, at: 0 })); });
  return { id: 'empuje', planned, templates: T, perWeek: 3, sessions, items, sets, exercise: (/** @type {string} */ e) => planned(e.split('/')[0])[+e.split('/')[1]][0], now, ...o };
}
const lacks = (/** @type {any} */ w, watch = MAIN) => missing(coverage(w), watch), of = (/** @type {any} */ w, /** @type {string} */ m) => { const { m: _, ...r } = /** @type {any} */ (coverage(w).find((c) => c.m === m)); return r; };

test('T15-C1 · los 17 músculos del catálogo tienen su zona en el dibujo', () => {
  assert.equal(Object.keys(MUSCLES).length, 17); for (const m of Object.keys(MUSCLES)) assert.match(BODY.front[m] ?? BODY.back[m] ?? '', /^M\d.*Z$/, m);
  for (const side of [BODY.front, BODY.back]) for (const m of Object.keys(side)) assert.ok(m === '' || m in MUSCLES, `${m} no es un músculo del catálogo`);
});
test('T15-C3 · la cuenta semanal es correcta, también en domingo a medianoche y con el cambio de hora', () => {
  const count = (/** @type {number} */ start, /** @type {number} */ now) => muscleSeries([...seriesBetween([{ id: 's', name: '', start, end: start + 1 }], [{ id: 'i', session: 's', exercise: 'e', order: 0 }], [0, 1, 2].map((slot) => ({ id: `${slot}`, item: 'i', slot, at: start + 9 * HOUR })), weekStart(now), weekStart(now, 1))].map(([, n]) => [x(['chest'], ['triceps', 'chest']), n]));
  const next = at(2026, 5, 22); assert.deepEqual(count(next - 1, next - 2), { chest: 3, triceps: 1.5 }, 'el domingo a las 23:59 es de la semana que acaba'); assert.deepEqual(count(next - 1, next), {}); assert.deepEqual(count(next, next - 1), {}); assert.deepEqual(count(next, next + 6 * 24 * HOUR), { chest: 3, triceps: 1.5 });
  // En las semanas en que cambia la hora, de 167 y de 169 horas.
  for (const [mon, hours] of [[at(2026, 2, 23), 167], [at(2026, 9, 19), 169]]) { const end = weekStart(mon, 1); assert.equal((end - mon) / HOUR, hours); assert.equal(new Date(end).getHours(), 0); assert.equal(weekStart(end - 1), mon); assert.equal(weekStart(end), end); assert.deepEqual(count(end - 1, mon), { chest: 3, triceps: 1.5 }); assert.deepEqual(count(end, mon), {}); assert.equal(restOfWeek(T, [], 3, end - 1).length, 1); assert.equal(restOfWeek(T, [], 3, mon).length, 3); }
  assert.equal(weekStart(at(2027, 0, 1)), at(2026, 11, 28), 'la semana puede empezar el año anterior');
  // Hecho, en esta sesión y previsto se suman una sola vez.
  assert.deepEqual(of(week('e', MON + 24 * HOUR, { id: 'tiron' }), 'shoulders'), { here: 0, done: 5, ahead: 0, total: 5 }); assert.deepEqual(of(week('e', MON + 24 * HOUR, { id: 'tiron' }), 'lats'), { here: 4, done: 0, ahead: 0, total: 4 }); assert.deepEqual(of(week('e', MON + 24 * HOUR, { id: 'tiron' }), 'glutes'), { here: 0, done: 0, ahead: 2, total: 2 });
  assert.deepEqual(of(week('', MON, { perWeek: 6 }), 'chest'), { here: 4, done: 0, ahead: 4, total: 8 }, 'dos vueltas por semana'); assert.deepEqual(of(week('e', MON + 24 * HOUR), 'chest'), { here: 4, done: 4, ahead: 0, total: 4 }, 'ya hecha: lo que se cambia es para la próxima');
  const live = week('e', MON + HOUR / 2); live.sessions[0].end = null; assert.deepEqual(of(live, 'chest'), { here: 4, done: 0, ahead: 0, total: 4 }); assert.deepEqual(of({ ...live, id: 'tiron' }, 'chest'), { here: 0, done: 0, ahead: 4, total: 4 }, 'la que está en marcha no cuenta dos veces'); live.sessions[0].template = null; assert.equal(of(live, 'chest').done, 4);
});
test('T15-C5 · el lunes, con el resto de la semana ya planificada, no avisa de lo que harás otro día', () => {
  for (const [days, day] of /** @type {[string, number][]} */ ([['', 0], ['e', 1], ['e-', 2], ['e-t', 3], ['e-t-', 4], ['e-t-p', 5], ['e-t-p-', 6]])) for (const { id } of T) assert.deepEqual(lacks(week(days, MON + day * 24 * HOUR, { id })), [], `${id}, el día ${day + 1}`);
  assert.deepEqual(coverage(week('', MON)).filter((c) => c.ahead && !c.here).map((c) => c.m).sort(), ['abdominals', 'biceps', 'calves', 'glutes', 'hamstrings', 'lats', 'middle-back', 'quadriceps'], 'sale como previsto');
  // Lo que ya no da tiempo a hacer sí falta.
  const legs = ['quadriceps', 'hamstrings', 'glutes', 'abdominals', 'calves']; assert.deepEqual(lacks(week('e', MON + 6 * 24 * HOUR, { id: 'tiron' })), legs, 'el domingo solo queda una'); assert.deepEqual(lacks(week('e----t', MON + 5 * 24 * HOUR + 2 * HOUR, { id: 'empuje' })), [], 'el sábado, ya entrenado, queda el domingo'); assert.deepEqual(lacks(week('e-----t', MON + 6 * 24 * HOUR + 2 * HOUR, { id: 'empuje' })), legs);
  assert.deepEqual(lacks(week('', MON, { perWeek: 2 })), legs, 'dos por semana no dan para las tres'); assert.deepEqual(lacks(week('', MON, { templates: T.slice(0, 2) })), legs);
  // Una suelta, sin grupo o en otra semana.
  assert.deepEqual(lacks(week('', MON, { id: 'suelta', templates: [] })), MAIN); assert.deepEqual(lacks(week('', MON, { id: 'suelta' })), []); assert.deepEqual(lacks(week('etp', MON + 7 * 24 * HOUR, { templates: [], id: 'empuje' })), MAIN.filter((m) => !['chest', 'shoulders', 'triceps'].includes(m)));
});
test('se vigilan los músculos elegidos y, si no se ha elegido, los principales', () => {
  assert.equal(watched(undefined), MAIN); assert.deepEqual(watched(''), []); assert.deepEqual(watched('neck,calves,chest'), ['chest', 'calves', 'neck']); assert.ok(isMuscleList(watched(Object.keys(MUSCLES).join()).join())); assert.equal(watched(Object.keys(MUSCLES).join()).length, 17);
  assert.deepEqual(lacks(week('', MON), []), []); assert.deepEqual(lacks(week('', MON), watched('neck,chest')), ['neck']); assert.deepEqual(lacks(week('', MON, { id: 'suelta', templates: [] }), watched('neck')), []);
});
