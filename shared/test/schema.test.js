import test from 'node:test';
import assert from 'node:assert/strict';
import { isMuscleList, muscleList, MUSCLES } from '../src/muscles.js';
import { createOp, editOp, applyOp, validateOp } from '../src/ops.js';
import { stampOf } from '../src/hlc.js';
import { ID, isCatalog, isDate, SCHEMA } from '../src/schema.js';

const long = (n) => 'x'.repeat(n), names = [['Press', long(60)], ['', '   ', long(61), 7, null]], refs = [['abcd', 'c-press-banca'], ['a', 'a b c d', '', 3]], order = [[0, 1e6], [-1, 0.5, 1e6 + 1, '1']], rest = [[null, 0, 3600], [-1, 3601, 1.5]], moment = [[0, 1e14], [-1, 1.5, null, 1e14 + 1]], bool = [[true, false], [0, 'true', null]];
const plan = [['60000:10:', '::45', '::', '0:0:0', '1000000:999:36000', Array(30).fill('1:1:').join(';'), 'd5000', 't450v10000+t150v12000;t60'], ['', 't60;1:1:', 't0', '60000:10', '-1:10:', '60000:9.5:', '60000,10', '01:1:', '1000001:1:', '1:1000:', '1::36001', '1:1:;', ' 1:1:', Array(31).fill('1:1:').join(';'), null, 5, '1e3:1:']];
const cases = {
  exercise: { name: names, muscles: [['chest', 'chest,triceps'], ['', 'pecho', 'chest,chest', 'chest,', 'toString', null]], secondary: [['', 'lats'], ['x', null]], gear: [['', long(40)], [long(41)]], measure: [['weight', 'reps', 'time', 'treadmill', 'other'], ['distance', 'cardio', 'toString', null]], photo: [[null, 'foto1'], ['x', 3]], archived: bool },
  session: { name: names, start: moment, end: [[null, 5], [-1, 2.5]], template: [[null, ...refs[0]], refs[1]], note: [['', long(300)], [long(301), 3]] },
  item: { session: refs, exercise: refs, order, rest, plan },
  set: { item: refs, slot: [[0, 29], [-1, 30, 1.5]], at: moment, weight: [[null, 0, 2500, 1_000_000], [-1, 2.5, 1_000_001, '60', NaN]], reps: [[null, 0, 999], [-1, 9.5, 1000, '10', Infinity]], secs: [[null, 0, 36_000], [-1, 0.5, 36_001]], legs: [[null, '_', 'd5000', 't450v10000+t150v12000'], ['', 'd0', 'd5000t1800v10000', '60000:10:', 5]] },
  template: { name: names, program: [[null, 'prog'], ['a']], order }, titem: { template: refs, exercise: refs, order, rest, plan }, program: { name: names, order, perWeek: [[1, 14], [0, 15, 2.5]] },
  goal: { type: [['mark', 'sessions', 'muscle', 'cardio'], ['otra']], exercise: [[null, 'c-press'], ['x']], weight: [[null, 0, 1e6], [-1, 0.5]], reps: [[null, 1, 999], [0, 1000]], secs: [[null, 1, 36_000], [0, 36_001]], dist: [[null, 1, 1e6], [0, 1e6 + 1, 0.5]], muscle: [[null, 'chest'], ['pecho', 'toString']], count: [[null, 1, 3000], [0, 3001, 1.5]], from: moment, due: [[null, '2026-12-31'], ['2026-02-30', 5]], closed: [[null, 9], [-1]] },
  prefs: { theme: [['auto', long(20)], ['', long(21)]], awake: bool, program: [[null, 'prog'], ['a']], watch: [['', 'chest,lats'], ['x', null]], target: [[1, 50], [0, 51, 9.5]] },
};
for (const [e, fields] of Object.entries(cases)) test(`T04-C5 · valores posibles e imposibles de ${e}`, () => {
  assert.deepEqual(Object.keys(fields).sort(), Object.keys(SCHEMA[e].fields).sort(), 'están todos sus campos');
  for (const [f, [good, bad]] of Object.entries(fields)) { for (const v of good) assert.ok(SCHEMA[e].fields[f](v), `${f} debe admitir ${v}`); for (const v of bad) assert.ok(!SCHEMA[e].fields[f](v), `${f} debe rechazar ${v}`); }
});
test('T04-C5 · un peso negativo o media repetición no se guardan ni llegando de fuera', () => {
  const m = (n) => ({ id: `op-${n}`, group: 'grupo', stamp: stampOf(n, 0, 'aaaaaa') }), ok = { item: 'item-1', slot: 0, at: 1, weight: 57_500, reps: 8 }, op = createOp('set', 'set-1', ok, m(1)); assert.equal(validateOp(op), null);
  assert.match(validateOp({ ...op, after: { ...ok, weight: -2500 } }), /weight/); assert.match(validateOp({ ...op, after: { ...ok, reps: 7.5 } }), /reps/); assert.match(validateOp(editOp(applyOp(null, op), { reps: 7.5 }, m(2))), /reps/);
});
test('todos los tipos de dato se prueban, y lo obligatorio y las referencias existen', () => {
  assert.deepEqual(Object.keys(cases).sort(), Object.keys(SCHEMA).sort()); for (const s of Object.values(SCHEMA)) { for (const k of [...s.required, ...Object.keys(s.refs)]) assert.ok(s.fields[k], k); for (const e of Object.values(s.refs)) assert.ok(SCHEMA[e]); }
  assert.ok(ID.test('c-press-banca') && isCatalog('c-press-banca') && !isCatalog('k3j2h4g5'));
});
test('fechas: solo días que existen', () => { for (const d of ['2026-12-26', '2024-02-29', '1970-01-01', '2199-12-31']) assert.ok(isDate(d), d); for (const d of ['2026-02-29', '2026-13-01', '2026-1-1', '', null, 20261226, '2026-12-26T00:00', 'x2026-12-26', '1969-12-31', '2200-01-01']) assert.ok(!isDate(d), String(d)); });
test('los 17 músculos, con nombres distintos', () => { assert.equal(Object.keys(MUSCLES).length, 17); assert.equal(new Set(Object.values(MUSCLES)).size, 17); assert.ok(isMuscleList(Object.keys(MUSCLES).join())); assert.deepEqual([muscleList('chest,lats'), muscleList(''), muscleList(null)], [['chest', 'lats'], [], []]); });
