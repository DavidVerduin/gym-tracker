import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { openEngine } from '../client/engine.js';
import { CATALOG } from '../src/exercises.js';
import { MAIN } from '../src/muscles.js';
import { discard, planNow, put } from '../src/prepared.js';
import { offer, usedOf } from '../src/suggest.js';
import { begin, cardsOf, change, log, move, pastOf, setsOf } from '../src/training.js';
import { muscleSeries, seriesBetween } from '../src/week.js';

const BENCH = 'c-barbell-bench-press-medium-grip', PULL = 'c-pullups', SQUAT = 'c-barbell-squat', x = (/** @type {string} */ id) => /** @type {import('../src/exercises.js').Exercise} */ (CATALOG.find((e) => e.id === id));
const own = (/** @type {string} */ id, archived = false) => ({ ...x(BENCH), id, name: id, own: true, common: 0, archived });
const ses = (/** @type {string} */ id, /** @type {number} */ start) => ({ id, name: id, start, end: start + 1 });

test('T13-C1 · los ejercicios ya usados salen antes que las recomendaciones, de más a menos veces', () => {
  const sessions = [ses('s1', 10), ses('s2', 20), ses('s3', 30)], items = [['s1', SQUAT], ['s2', SQUAT], ['s1', BENCH], ['s3', PULL], ['borrada', 'c-plank']].map(([session, exercise]) => ({ session, exercise }));
  const { used, more } = offer([own('Mía'), own('Quitada', true), ...CATALOG], usedOf(sessions, items, [{ exercise: 'c-face-pull' }, { exercise: SQUAT }]), {}, MAIN);
  assert.deepEqual(used.map((e) => e.id), [SQUAT, PULL, BENCH, 'c-face-pull', 'Mía']); assert.ok(more.length > 20); assert.ok(!more.some((e) => used.includes(e)), 'un usado no se recomienda');
});
test('T13-C2 · las recomendaciones empiezan por los grupos menos trabajados esta semana', () => {
  const sessions = [ses('antes', 5), ses('s1', 100)], items = [{ id: 'a', session: 's1', exercise: BENCH, order: 0, plan: '::' }, { id: 'b', session: 'antes', exercise: PULL, order: 0, plan: '::' }], sets = ['a', 'a', 'a', 'a', 'b'].map((item, i) => ({ id: `d${i}`, item, slot: i, at: 1, weight: 1, reps: 1, secs: null }));
  const done = seriesBetween(sessions, items, sets, 50, 200); assert.deepEqual([...done], [[BENCH, 4]]); const series = muscleSeries([...done].map(([id, n]) => [x(id), n])); assert.deepEqual(series, { chest: 4, shoulders: 2, triceps: 2 });
  const { more } = offer(CATALOG, new Map(), series, MAIN), first = more.slice(0, MAIN.length).map((e) => e.muscles[0]); assert.deepEqual(first, ['lats', 'quadriceps', 'hamstrings', 'middle-back', 'glutes', 'biceps', 'abdominals', 'calves', 'shoulders', 'triceps', 'chest']);
  assert.equal(more[MAIN.length].muscles[0], 'lats', 'tras uno de cada, vuelve a empezar'); assert.equal(new Set(more).size, more.length); assert.ok(more.every((e) => e.common), 'solo habituales');
  assert.equal(offer(CATALOG, new Map(), {}, ['calves', 'neck']).more[0].muscles[0], 'calves', 'con menos músculos vigilados, solo esos');
});
test('un ejercicio preparado recuerda lo último que se hizo en esa sesión, salvo que se haya cambiado después', () => {
  const todo = { id: 't', template: 'pesado', exercise: BENCH, order: 0, plan: '80000:5:' }, past = (/** @type {string} */ template, /** @type {number} */ start, /** @type {string} */ plan) => /** @type {any} */ ({ session: { ...ses(`s${start}`, start), template }, plan });
  assert.equal(planNow(todo, 10, []), '80000:5:'); assert.equal(planNow(todo, 10, [past('ligero', 30, '50000:12:'), past('pesado', 20, '82500:5:'), past('pesado', 15, '81000:5:')]), '82500:5:'); assert.equal(planNow(todo, 25, [past('pesado', 20, '82500:5:')]), '80000:5:');
});
test('T13-C6 · cambiar o borrar una sesión preparada no altera las ya hechas', async () => {
  let now = 1000; const e = await openEngine({ name: 'x', idb: new IDBFactory(), now: () => ++now });
  await e.run([{ do: 'create', entity: 'template', id: 'tpl1', fields: { name: 'Empuje', order: 0 } }, ...put('tpl1', [{ exercise: BENCH, plan: '60000:10:;60000:10:', rest: 90 }, { exercise: PULL, plan: ':8:' }], 0)]);
  const todos = () => e.all('titem').sort((a, b) => a.order - b.order), cards = () => cardsOf('tpl1', todos().map((t) => ({ ...t, session: t.template })), []);
  assert.deepEqual(todos().map((t) => [t.exercise, t.order, t.plan, t.rest]), [[BENCH, 0, '60000:10:;60000:10:', 90], [PULL, 1, ':8:', undefined]]); assert.ok(e.when(todos()[0].id, 'plan') >= 1000); assert.equal(e.when('nada', 'plan'), 0);
  await e.run(begin({ id: 'ses1', name: 'Empuje', start: 2000, template: 'tpl1' }, todos())); await e.run(cardsOf('ses1', e.all('item'), []).flatMap((c) => log(c, c.rows, 2100))); await e.run([{ do: 'edit', id: 'ses1', changes: { end: 3000 } }]);
  const history = () => JSON.stringify([e.all('session'), e.all('item'), e.all('set'), [BENCH, PULL].map((id) => pastOf(id, e.all('session'), e.all('item'), setsOf(e.all('set'))))]), before = history();
  const [bench] = cards(); await e.run(change(bench, bench.rows, 'weight', () => 90000)); await e.run(move(cards(), 0, 1)); await e.run(put('tpl1', [{ exercise: SQUAT, plan: '1:1:' }], 2)); await e.run([{ do: 'edit', id: 'tpl1', changes: { name: 'Otra' } }]);
  assert.deepEqual(todos().map((t) => t.exercise), [PULL, BENCH, SQUAT]); assert.equal(todos()[1].plan, '90000:10:;90000:10:'); assert.equal(history(), before); await e.run(discard('tpl1', e.all('titem'))); assert.deepEqual([e.all('template'), e.all('titem')], [[], []]); assert.equal(history(), before);
});
