import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isReady, kg, loadText } from '../src/load.js';
import { activeOf, cardsOf, isFull, log, move } from '../src/training.js';

const L = (/** @type {number | null} */ weight, /** @type {number | null} */ reps = null, /** @type {number | null} */ secs = null) => ({ weight, reps, secs });
const item = (/** @type {string} */ id, order = 0, plan = '60000:10:;60000:10:;60000:8:', session = 's1') => ({ id, session, exercise: 'c-x', order, plan });
const done = (/** @type {string} */ id, /** @type {string} */ i, /** @type {number} */ slot, weight = 60000, reps = 10) => ({ id, item: i, slot, at: 5, weight, reps, secs: null });

test('lo que se levanta se escribe como se dice', () => {
  assert.equal(kg(57500), '57,5'); assert.equal(kg(60000), '60'); assert.equal(kg(1250), '1,25');
  assert.equal(loadText(L(57500, 10), 'weight'), '57,5 kg × 10'); assert.equal(loadText(L(null, 10), 'weight'), '10 repeticiones'); assert.equal(loadText(L(60000), 'weight'), '60 kg'); assert.equal(loadText(L(null), 'weight'), 'Sin apuntar');
  assert.equal(loadText(L(null, 1), 'reps'), '1 repetición'); assert.equal(loadText(L(10000, 8), 'reps'), '8 repeticiones con 10 kg'); assert.equal(loadText(L(null), 'reps'), 'Sin apuntar');
  assert.equal(loadText(L(null, null, 45), 'time'), '45 s'); assert.equal(loadText(L(5000, null, 45), 'time'), '45 s con 5 kg'); assert.equal(loadText(L(null), 'time'), 'Sin apuntar');
});
test('una serie se puede dar por hecha si tiene lo que se mide', () => {
  assert.ok(isReady(L(60000, 10), 'weight')); assert.ok(!isReady(L(null, 10), 'weight')); assert.ok(!isReady(L(60000), 'weight')); assert.ok(isReady(L(null, 10), 'reps')); assert.ok(!isReady(L(null), 'reps')); assert.ok(isReady(L(null, null, 30), 'time')); assert.ok(!isReady(L(null, 10), 'time'));
});
test('la sesión en marcha es la última que empezó y no ha terminado', () => {
  const s = (/** @type {string} */ id, /** @type {number} */ start, /** @type {number | null} */ end = null) => ({ id, name: 'x', start, end });
  assert.equal(activeOf([]), null); assert.equal(activeOf([s('a', 1, 2)]), null); assert.equal(activeOf([s('a', 1), s('b', 3), s('c', 9, 10)])?.id, 'b'); assert.equal(activeOf([s('b', 3), s('a', 3)])?.id, 'a');
});
test('las series se reparten por ejercicio, en su orden', () => {
  const cards = cardsOf('s1', [item('b', 1), item('a', 0), item('z', 0, '::30', 'otra'), item('c', 1)], [done('d1', 'b', 0), done('d2', 'a', 1), done('d3', 'z', 0)]);
  assert.deepEqual(cards.map((c) => [c.item.id, c.done, c.rows.length]), [['a', 1, 3], ['b', 1, 3], ['c', 0, 3]]); assert.ok(!isFull(cards[0])); assert.ok(isFull(cardsOf('s1', [item('a', 0, '1:1:')], [done('d', 'a', 0)])[0]));
});
test('apuntar guarda lo previsto y no repite las hechas', () => {
  const [c] = cardsOf('s1', [item('a')], [done('d', 'a', 0)]); assert.deepEqual(log(c, c.rows, 100), [{ do: 'create', entity: 'set', fields: { item: 'a', slot: 1, at: 100, weight: 60000, reps: 10, secs: null } }, { do: 'create', entity: 'set', fields: { item: 'a', slot: 2, at: 101, weight: 60000, reps: 8, secs: null } }]);
});
test('mover un ejercicio numera solo lo que cambia, también si dos tenían el mismo puesto', () => {
  const cards = cardsOf('s1', [item('a', 0), item('b', 1), item('c', 2)], []); assert.deepEqual(move(cards, 2, 1), [{ do: 'edit', id: 'c', changes: { order: 1 } }, { do: 'edit', id: 'b', changes: { order: 2 } }]);
  assert.deepEqual(move(cardsOf('s1', [item('a', 0), item('b', 0)], []), 0, 1), [{ do: 'edit', id: 'b', changes: { order: 0 } }, { do: 'edit', id: 'a', changes: { order: 1 } }].filter((x) => x.id === 'a')); assert.deepEqual(move(cards, 1, 1), []);
});
