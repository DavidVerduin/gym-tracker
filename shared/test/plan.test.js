import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { IDBFactory } from 'fake-indexeddb';
import { openEngine } from '../client/engine.js';
import { createClock } from '../src/hlc.js';
import { applyOp, createOp, deleteOp, editOp, isAlive, view } from '../src/ops.js';
import { decodePlan, encodePlan, isPlan, MAX_SETS, rowsOf } from '../src/plan.js';

const kg = (weight, reps) => ({ weight, reps, secs: null }), PLAN = encodePlan([kg(60_000, 10), kg(60_000, 10), kg(60_000, 8)]), item = { session: 'ses-1', exercise: 'c-press', order: 0, plan: PLAN };

test('las series previstas van y vuelven igual', () => {
  assert.equal(PLAN, '60000:10:;60000:10:;60000:8:'); assert.deepEqual(decodePlan('::45'), [{ weight: null, reps: null, secs: 45 }]);
  const n = (max) => fc.option(fc.integer({ min: 0, max })); fc.assert(fc.property(fc.array(fc.record({ weight: n(1e6), reps: n(999), secs: n(36_000) }, { noNullPrototype: true }), { minLength: 1, maxLength: MAX_SETS }), (l) => { const t = encodePlan(l); assert.ok(isPlan(t)); assert.deepEqual(decodePlan(t), l); }));
});
test('cada hueco enseña lo hecho o lo previsto, y lo hecho nunca se esconde', () => {
  const s = (id, slot, at, reps = 10) => ({ id, item: 'i', slot, at, ...kg(60_000, reps) }), rows = (l, plan = PLAN) => rowsOf({ plan }, l).map((r) => [r.slot, r.id, r.reps]);
  assert.deepEqual(rows([]), [[0, null, 10], [1, null, 10], [2, null, 8]]); assert.deepEqual(rows([s('a', 1, 5, 7)]), [[0, null, 10], [1, 'a', 7], [2, null, 8]]);
  assert.deepEqual(rows([s('b', 0, 9), s('a', 0, 5), s('d', 4, 1), s('c', 0, 9)]), [[0, 'a', 10], [0, 'b', 10], [0, 'c', 10], [1, null, 10], [2, null, 8], [4, 'd', 10]]); assert.deepEqual(rowsOf({ plan: '::45' }, [{ id: 'a', item: 'i', slot: 0, at: 1 }]), [{ slot: 0, id: 'a', at: 1, weight: null, reps: null, secs: null }]);
});
test('T04-C3 · una serie apuntada en el móvil y otra en la web, en el mismo ejercicio, se conservan las dos', async () => {
  const devices = await Promise.all(['móvil', 'web'].map(() => openEngine({ name: 'x', idb: new IDBFactory() }))), ops = async (e) => (await e.queue()).flatMap((q) => q.ops), [a, b] = devices;
  await a.run([{ do: 'create', entity: 'session', id: 'ses-1', fields: { name: 'Empuje', start: 1 } }, { do: 'create', entity: 'item', id: 'item-1', fields: item }]); const base = await ops(a);
  // Las dos apuntan la primera serie, cada una sin saber de la otra; el móvil además corrige lo previsto.
  const mark = (id, at, reps) => createOp('set', id, { item: 'item-1', slot: 0, at, ...kg(60_000, reps) }, { id: `op-${id}`, group: `gr-${id}`, stamp: createClock({ device: id === 'set-a' ? 'aaaaaa' : 'bbbbbb', now: () => 9e12 + at }).next() });
  const plan = editOp(base.slice(1).reduce(applyOp, null), { plan: `${PLAN};60000:8:` }, { id: 'op-plan', group: 'gr-plan', stamp: createClock({ device: 'aaaaaa', now: () => 9.1e12 }).next() });
  for (const order of [[mark('set-a', 5, 10), plan, mark('set-b', 6, 9)], [mark('set-b', 6, 9), mark('set-a', 5, 10), plan]]) {
    const recs = new Map(); for (const op of [...base, ...order]) recs.set(op.entityId, applyOp(recs.get(op.entityId), op));
    const sets = [...recs.values()].filter((r) => r.entity === 'set').map(view); assert.deepEqual(rowsOf(view(recs.get('item-1')), sets).map((r) => [r.slot, r.id, r.reps]), [[0, 'set-a', 10], [0, 'set-b', 9], [1, null, 10], [2, null, 8], [3, null, 8]]);
  }
  b.close(); a.close();
});
test('T04-C3 · con cualquier mezcla de series apuntadas, corregidas y borradas en dos dispositivos, no desaparece ninguna que nadie borrara', () => {
  const act = fc.record({ d: fc.integer({ min: 0, max: 1 }), what: fc.constantFrom('mark', 'mark', 'mark', 'fix', 'remove', 'sync'), slot: fc.nat(4), pick: fc.nat(9) });
  fc.assert(fc.property(fc.array(act, { maxLength: 30 }), (list) => {
    let t = 1_800_000_000_000, n = 0; const all = [], removed = new Set(), devs = ['aaaaaa', 'bbbbbb'].map((device) => ({ clock: createClock({ device, now: () => t }), recs: new Map(), seen: 0 }));
    const put = (d, op) => d.recs.set(op.entityId, applyOp(d.recs.get(op.entityId), op)), push = (d, op) => { if (op) { put(d, op); all.push(op); } }, learn = (d) => { for (; d.seen < all.length; d.seen++) { d.clock.observe(all[d.seen].stamp); put(d, all[d.seen]); } }, m = (d) => ({ id: `op-${++n}`, group: `gr-${n}`, stamp: d.clock.next() });
    const marked = []; for (const a of list) {
      const d = devs[a.d], mine = [...d.recs.values()].filter(isAlive), r = mine[a.pick % (mine.length || 1)]; t += 5;
      if (a.what === 'sync') learn(d); else if (a.what === 'mark') { const id = `set-${++n}`; marked.push(id); push(d, createOp('set', id, { item: 'item-1', slot: a.slot, at: t, ...kg(50_000, 5) }, m(d))); } else if (r && a.what === 'fix') push(d, editOp(r, { reps: a.pick }, m(d))); else if (r) { removed.add(r.id); push(d, deleteOp(r, m(d))); }
    }
    for (const d of devs) learn(d); const shown = devs.map((d) => rowsOf(item, [...d.recs.values()].filter(isAlive).map(view)).filter((x) => x.id).map((x) => x.id));
    assert.deepEqual(shown[0], shown[1]); for (const id of marked) assert.ok(shown[0].includes(id) || removed.has(id), id);
  }), { numRuns: Number(process.env.FC_RUNS ?? 500) });
});
