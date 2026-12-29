import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestOf, daysOf, doneOf, metricsOf, oneRep, pointsOf, since, ticks, valueText } from '../src/progress.js';
import { pastOf, setsOf } from '../src/training.js';

const at = (/** @type {number[]} */ ...d) => new Date(...d).getTime();
/** Una sesión por lista de series «peso en kg, repeticiones, segundos». */
function did(/** @type {(number | null)[][][]} */ ...list) {
  const sessions = list.map((_, i) => ({ id: `s${i}`, name: '', start: 1000 * (i + 1), end: 1000 * (i + 1) + 1 })), items = list.map((rows, i) => ({ id: `i${i}`, session: `s${i}`, exercise: 'x', order: 0, plan: rows.map(() => '::').join(';') }));
  const sets = list.flatMap((rows, i) => rows.map(([w, reps = null, secs = null], slot) => ({ id: `i${i}-${slot}`, item: `i${i}`, slot, at: 0, weight: w === null ? null : w * 1000, reps, secs }))); return { sessions, items, sets };
}
const days = (/** @type {ReturnType<typeof did>} */ d) => daysOf(pastOf('x', d.sessions, d.items, setsOf(d.sets)));
const values = (/** @type {ReturnType<typeof did>} */ d, /** @type {'weight' | 'reps' | 'time'} */ measure) => { const l = days(d); return Object.fromEntries(metricsOf(measure, l).map((m) => [m.id, pointsOf(l, m).map((p) => p.value)])); };

test('T16-C1 · peso máximo, volumen y repetición máxima estimada salen exactos', () => {
  // A mano: 60×10 + 60×9 + 62,5×8 = 600 + 540 + 500 = 1640 kg. Estimadas: 80, 78 y 79,17: gana la de 60×10, aunque no sea la de más peso.
  assert.deepEqual(values(did([[60, 10], [60, 9], [62.5, 8]], [[70, 1], [50, 12]]), 'weight'), { top: [62_500, 70_000], max: [80_000, 70_000], volume: [1_640_000, 670_000] });
  assert.equal(oneRep(100_000, 1), 100_000); assert.equal(oneRep(100_000, 3), 110_000.00000000001); assert.equal(oneRep(90_000, 5), 105_000); assert.equal(Math.round(/** @type {number} */ (oneRep(57_500, 7))), 70_917);
  assert.deepEqual(values(did([[null, 8], [null, 12]], [[10, 5]]), 'reps'), { top: [12, 5], volume: [20, 5], added: [10_000] }); assert.deepEqual(values(did([[null, null, 45], [null, null, 60]]), 'time'), { top: [60], volume: [105] });
  // De dónde sale cada marca, y con empates la primera vez.
  const l = days(did([[60, 10]], [[65, 3], [65, 5]], [[65, 8]])), best = bestOf(pointsOf(l, metricsOf('weight', l)[0])); assert.deepEqual([best?.id, best?.row?.reps], ['s1', 3]); assert.equal(bestOf([]), null);
  // Un ejercicio que sale dos veces en la misma sesión cuenta como uno; las series sin hacer no cuentan.
  const twice = did([[60, 10]], [[70, 5]]); twice.items[1].session = 's0'; twice.items[1].order = 1; twice.items[0].plan = ':::;90000:9:'; assert.deepEqual(values(twice, 'weight'), { top: [70_000], max: [oneRep(70_000, 5)], volume: [950_000] });
});
test('T16-C2 · la estimación no se calcula con más de 12 repeticiones, y se enseña como aproximada', () => {
  assert.equal(oneRep(50_000, 12), 70_000); assert.equal(oneRep(50_000, 13), null); assert.equal(oneRep(50_000, 0), null); assert.equal(oneRep(50_000, null), null); assert.equal(oneRep(null, 5), null); assert.equal(oneRep(0, 5), null);
  assert.deepEqual(values(did([[50, 13], [40, 20]], [[50, 13], [30, 12]]), 'weight'), { top: [50_000, 50_000], max: [42_000], volume: [1_450_000, 1_010_000] }, 'sin ninguna serie que valga no hay punto');
  assert.match(metricsOf('weight', []).find((m) => m.id === 'max')?.name ?? '', /estimada/); assert.equal(valueText(70_916.6, 'kg', true), '70,9 kg');
});
test('los ejercicios hechos salen con sus veces y la última fecha', () => {
  const d = did([[60, 10]], [[60, 10]], [[60, 10]]); d.items.push({ id: 'otro', session: 's2', exercise: 'y', order: 1, plan: '::' }, { id: 'dos', session: 's0', exercise: 'x', order: 1, plan: '::' }); const by = setsOf([...d.sets, { id: 'z', item: 'dos', slot: 0, at: 0, weight: 1, reps: 1, secs: null }]);
  assert.deepEqual(doneOf(d.sessions, d.items, by), [{ exercise: 'x', times: 3, last: 3000 }]); d.sessions[2].end = /** @type {any} */ (null); assert.deepEqual(doneOf(d.sessions, d.items, by), [{ exercise: 'x', times: 2, last: 2000 }]); by.set('otro', []); d.sessions[2].end = 1; assert.deepEqual(doneOf(d.sessions, d.items, by).map((x) => x.exercise), ['x', 'y']);
});
test('los periodos van por meses de calendario', () => {
  assert.equal(since(0, at(2026, 5, 15)), 0); assert.equal(since(3, at(2026, 5, 15, 18, 30)), at(2026, 2, 15)); assert.equal(since(3, at(2026, 4, 31, 9)), at(2026, 1, 28), 'el 31 de mayo, tres meses antes es el 28 de febrero'); assert.equal(since(12, at(2028, 1, 29)), at(2027, 1, 28)); assert.equal(since(3, at(2026, 0, 10)), at(2025, 9, 10));
});
test('los valores se dicen con su unidad', () => {
  assert.equal(valueText(62_500, 'kg'), '62,5 kg'); assert.equal(valueText(1_640_000, 'kg'), '1.640 kg'); assert.equal(valueText(1, 'reps'), '1 repetición'); assert.equal(valueText(12, 'reps'), '12 repeticiones'); assert.equal(valueText(45, 'secs'), '45 s'); assert.equal(valueText(90, 'secs'), '1 min 30 s'); assert.equal(valueText(3600, 'secs'), '1 h'); assert.equal(valueText(0, 'secs'), '0 s');
});
test('las marcas del eje son redondas y abarcan los datos', () => {
  assert.deepEqual(ticks(52, 71), [50, 55, 60, 65, 70, 75]); assert.deepEqual(ticks(60, 60), [59, 60, 61]); assert.deepEqual(ticks(0, 0), [0, 1]); assert.deepEqual(ticks(8, 12), [8, 9, 10, 11, 12]); assert.deepEqual(ticks(1180, 1640), [1000, 1200, 1400, 1600, 1800]);
  for (let i = 0; i < 300; i++) { const a = Math.random() * 10 ** (i % 5), b = a + Math.random() * 10 ** (i % 6), t = ticks(a, b); assert.ok(t[0] <= a && t.at(-1) >= b && t.length >= 2 && t.length <= 8, `${a} ${b}: ${t}`); }
});
