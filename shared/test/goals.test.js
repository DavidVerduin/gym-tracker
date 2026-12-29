import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { openEngine } from '../client/engine.js';
import { check, dueEnd, goalText } from '../src/goals.js';
import { begin, cardsOf, log, setsOf, unlog } from '../src/training.js';

const H = 3_600_000, DAY = 24 * H, MON = new Date(2026, 5, 15, 18).getTime(), X = { banca: { name: 'Press de banca', muscles: ['chest'], secondary: ['triceps'], measure: 'weight' }, dominadas: { name: 'Dominadas', muscles: ['lats'], secondary: ['biceps'], measure: 'reps' }, plancha: { name: 'Plancha', muscles: ['abdominals'], secondary: [], measure: 'time' } };
const exercise = (/** @type {string} */ id) => /** @type {any} */ (X)[id] ?? null;
/** Sesiones hechas: [días desde el lunes, ejercicio, series «kg, repeticiones, segundos»]. */
function did(/** @type {[number, string, (number | null)[][]][]} */ ...list) {
  const sessions = list.map(([d], i) => ({ id: `s${i}`, name: '', start: MON + d * DAY, end: MON + d * DAY + H })), items = list.map(([, x], i) => ({ id: `i${i}`, session: `s${i}`, exercise: x, order: 0, plan: '::' }));
  return { sessions, items, by: setsOf(list.flatMap(([d, , rows], i) => rows.map(([w, reps = null, secs = null], slot) => ({ id: `i${i}-${slot}`, item: `i${i}`, slot, at: MON + d * DAY + slot, weight: w === null ? null : w * 1000, reps, secs })))), exercise };
}
const goal = (/** @type {any} */ g) => ({ id: 'meta', from: MON, ...g }), short = (/** @type {any} */ g, /** @type {any} */ l, now = MON + DAY) => { const { best, hits, ratio, ...r } = check(goal(g), l, now); return { ...r, ratio: Math.round(ratio * 1000) / 1000, best: best?.id ?? null, hits: hits.map((h) => h.session).join() }; };

test('T17-C1 · el avance de cada tipo de meta se calcula solo a partir de lo apuntado', () => {
  // Una marca: 62,5 × 10 se acerca más a 70 × 8 que 65 × 6, porque a esa le faltan más repeticiones.
  const mark = { type: 'mark', exercise: 'banca', weight: 70_000, reps: 8 }, bench = did([-20, 'banca', [[65, 6], [62.5, 10]]], [0, 'dominadas', [[null, 12]]]);
  assert.deepEqual(short(mark, bench), { state: 'open', value: 0, streak: 0, ratio: 0.893, best: 'i0-1', hits: '' }); assert.equal(short(mark, did()).ratio, 0); assert.deepEqual(short(mark, did([-20, 'banca', [[60, 10]]], [0, 'banca', [[70, 7], [72.5, 8], [80, 8]]])), { state: 'met', value: 0, streak: 0, ratio: 1, best: 'i1-1', hits: 's1' });
  assert.deepEqual([short({ type: 'mark', exercise: 'dominadas', reps: 15 }, bench).ratio, short({ type: 'mark', exercise: 'dominadas', reps: 12 }, bench).state, short({ type: 'mark', exercise: 'dominadas', reps: 8, weight: 10_000 }, bench).ratio], [0.8, 'met', 0], 'con peso añadido, sin peso no vale'); assert.equal(short({ type: 'mark', exercise: 'plancha', secs: 60 }, did([0, 'plancha', [[null, null, 45]]])).ratio, 0.75);
  // Las sesiones de cada semana, desde el lunes. Una sin nada hecho no cuenta, ni la que está en marcha.
  const three = did([-7, 'banca', [[60, 10]]], [0, 'banca', [[60, 10]]], [1, 'plancha', [[null, null, 30]]], [2, 'banca', []], [3, 'dominadas', [[null, 5]]]), week = { type: 'sessions', count: 3 };
  assert.deepEqual(short(week, three, MON + 3 * DAY + 2 * H), { state: 'met', value: 3, streak: 1, ratio: 1, best: null, hits: 's4' }); three.sessions[4].end = /** @type {any} */ (null); assert.deepEqual(short(week, three, MON + 3 * DAY), { state: 'open', value: 2, streak: 0, ratio: 0.667, best: null, hits: '' });
  // Series de un músculo: enteras si es el principal y medias si ayuda.
  const chest = did([0, 'banca', [[60, 10], [60, 10], [60, 10]]], [2, 'banca', [[60, 10], [60, 10]]]); assert.deepEqual(short({ type: 'muscle', muscle: 'triceps', count: 2 }, chest, MON + 3 * DAY), { state: 'met', value: 2.5, streak: 1, ratio: 1, best: null, hits: 's1' }); assert.equal(short({ type: 'muscle', muscle: 'chest', count: 10 }, chest).ratio, 0.5); assert.equal(short({ type: 'muscle', muscle: 'calves', count: 10 }, chest).value, 0);
});
test('las semanales empiezan de cero cada lunes y cuentan las semanas conseguidas', () => {
  const l = did(...[0, 2, 7, 9, 14, 21, 23, 28, 30].map((d) => /** @type {[number, string, number[][]]} */ ([d, 'banca', [[60, 10]]]))), g = { type: 'sessions', count: 2 };
  assert.deepEqual(short(g, l, MON + 30 * DAY + 2 * H), { state: 'met', value: 2, streak: 2, ratio: 1, best: null, hits: 's1,s3,s6,s8' }); assert.deepEqual(short(g, l, MON + 35 * DAY), { state: 'open', value: 0, streak: 2, ratio: 0, best: null, hits: 's1,s3,s6,s8' }, 'el lunes la racha sigue: aún hay tiempo'); assert.equal(short(g, l, MON + 42 * DAY).streak, 0);
  assert.equal(short({ ...g, from: MON + 8 * DAY }, l, MON + 30 * DAY).hits, 's3,s6,s8', 'cuenta desde el lunes de la semana en que se pone');
});
test('T17-C3 · si se deshace la serie que la cumplió, vuelve a estar pendiente', async () => {
  let now = MON; const e = await openEngine({ name: 'x', idb: new IDBFactory(), now: () => ++now }), g = /** @type {any} */ (goal({ type: 'mark', exercise: 'c-uno', weight: 60_000, reps: 10 })), see = () => { const { state, hits } = check(g, { sessions: e.all('session'), items: e.all('item'), by: setsOf(e.all('set')), exercise }, MON + DAY); return [state, hits.length]; };
  await e.run(begin({ id: 'ses1', name: 'Empuje', start: MON }, [{ exercise: 'c-uno', plan: '60000:10:;60000:9:' }])); const c = () => cardsOf('ses1', e.all('item'), e.all('set'))[0]; const done = await e.run(log(c(), c().rows, MON + 5)); assert.deepEqual(see(), ['open', 0], 'a mitad de la sesión no avisa'); await e.run([{ do: 'edit', id: 'ses1', changes: { end: MON + H } }]); assert.deepEqual(see(), ['met', 1]);
  await e.undoGroup(/** @type {any} */ (done).group); assert.deepEqual(see(), ['open', 0]); await e.undo(); assert.deepEqual(see(), ['met', 1], 'y al rehacerla, conseguida otra vez'); await e.run([{ do: 'edit', id: c().rows[0].id ?? '', changes: { weight: 57_500 } }]); assert.deepEqual(see(), ['open', 0], 'también al corregirla'); await e.undo(); await e.run(unlog(c(), c().rows.slice(0, 1))); assert.deepEqual(see(), ['open', 0]);
});
test('los plazos: vence al acabar el día, y ampliar o cerrar no borra lo conseguido', () => {
  const l = did([0, 'banca', [[60, 10]]], [2, 'banca', [[60, 10]]], [10, 'banca', [[70, 8]]]), mark = { type: 'mark', exercise: 'banca', weight: 70_000, reps: 8, due: '2026-06-20' }, end = new Date(2026, 5, 21).getTime(); assert.equal(dueEnd('2026-06-20'), end); assert.equal(dueEnd(null), Infinity); assert.equal((dueEnd('2026-03-29') - new Date(2026, 2, 29).getTime()) / H < 24.01, true);
  const early = { ...l, sessions: l.sessions.slice(0, 2) }; assert.equal(short(mark, early, end - 1).state, 'open'); assert.equal(short(mark, early, end).state, 'late'); assert.equal(short({ ...mark, due: '2026-07-20' }, early, end).state, 'open'); assert.equal(short(mark, l, end + 9 * DAY).state, 'met', 'fuera de plazo también vale'); assert.deepEqual([short({ ...mark, closed: end }, l, end + DAY).state, short({ ...mark, closed: end }, l, end + DAY).hits], ['closed', ''], 'lo hecho después de cerrarla no cuenta');
  const week = { type: 'sessions', count: 2, due: '2026-06-20' }; assert.deepEqual([short(week, l, end).state, short(week, l, end).hits], ['late', 's1']); assert.deepEqual([short({ ...week, closed: end }, l, end + 30 * DAY).state, short({ ...week, closed: end }, l, end + 30 * DAY).hits], ['closed', 's1']);
});
test('las metas se dicen con palabras', () => {
  assert.equal(goalText(goal({ type: 'mark', exercise: 'banca', weight: 70_000, reps: 8 }), exercise), 'Press de banca: 70 kg × 8'); assert.equal(goalText(goal({ type: 'mark', exercise: 'dominadas', reps: 8, weight: 10_000 }), exercise), 'Dominadas: 8 repeticiones con 10 kg'); assert.equal(goalText(goal({ type: 'mark', exercise: 'plancha', secs: 90 }), exercise), 'Plancha: 90 s'); assert.equal(goalText(goal({ type: 'mark', exercise: 'nada', weight: 5000, reps: 1 }), exercise), 'Ejercicio: 5 kg × 1');
  assert.equal(goalText(goal({ type: 'sessions', count: 3 }), exercise), '3 sesiones por semana'); assert.equal(goalText(goal({ type: 'sessions', count: 1 }), exercise), '1 sesión por semana'); assert.equal(goalText(goal({ type: 'muscle', muscle: 'middle-back', count: 12 }), exercise), '12 series de espalda media por semana'); assert.equal(goalText(goal({ type: 'muscle', muscle: 'chest', count: 1 }), exercise), '1 serie de pecho por semana');
});
