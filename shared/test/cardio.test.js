import assert from 'node:assert/strict';
import { test } from 'node:test';
import fc from 'fast-check';
import { addLeg, CARDIO, clock, decodeLegs, derived, distText, dropLeg, editLeg, emptyLeg, encodeLegs, flip, isCardio, isKnown, isLegs, isOutside, isSteady, lapsText, legsOf, nudge, only, put, readLeg, showLeg, solve, speedText, totals } from '../src/cardio.js';
import { coverage } from '../src/coverage.js';
import { MEASURES } from '../src/exercises.js';
import { check } from '../src/goals.js';
import { isReady, loadText, setsText } from '../src/load.js';
import { decodePlan, encodePlan, isPlan, rowsOf } from '../src/plan.js';
import { lately, planned, stalled } from '../src/quality.js';
import { offer } from '../src/suggest.js';
import { addRow, cardsOf, change, isFull, log, planFor, removeRow, reshape, resize, setsOf, unlog } from '../src/training.js';
import { muscleSeries, weekStart } from '../src/week.js';

/** @typedef {import('../src/cardio.js').Leg} Leg */
/** @typedef {import('../src/cardio.js').LegField} LegField */
/** @typedef {import('../src/cardio.js').Cardio} Cardio */
const KINDS = /** @type {Cardio[]} */ (Object.keys(CARDIO)), RUNS = { numRuns: Number(process.env.FC_RUNS ?? 2000) };
const leg = (/** @type {Partial<Leg>} */ x) => ({ ...emptyLeg(), ...x }), code = (/** @type {Partial<Leg>[]} */ ...l) => encodeLegs(l.map(leg));
const km5 = code({ dist: 5000 }), LAP = code({ secs: 450, speed: 10_000 }, { secs: 150, speed: 12_000 });
const int = (/** @type {number} */ min, /** @type {number} */ max) => fc.integer({ min, max }), maybe = (/** @type {fc.Arbitrary<number>} */ x) => fc.option(x, { freq: 2 });

test('T28-C1 · con dos de distancia, tiempo y velocidad sale el tercero, y con uno solo también vale', () => {
  /** @type {[Partial<Leg>, ReturnType<typeof derived>][]} */
  const cases = [[{ dist: 5000, secs: 1800 }, { field: 'speed', value: 10_000 }], [{ dist: 5000, speed: 5500 }, { field: 'secs', value: 5000 / 5500 * 3600 }], [{ secs: 450, speed: 10_000 }, { field: 'dist', value: 1250 }], [{ secs: 2700, speed: 9600 }, { field: 'dist', value: 7200 }],
    [{ dist: 5000 }, null], [{ secs: 600 }, null], [{ speed: 9000 }, null], [{ level: 8 }, null], [{}, null]];
  for (const [l, want] of cases) { assert.deepEqual(derived(leg(l)), want, JSON.stringify(l)); assert.deepEqual(solve(leg(l)), leg({ ...l, ...(want ? { [want.field]: want.value } : {}) })); }
  for (const l of [{ dist: 5000 }, { secs: 600 }, { dist: 5000, secs: 1800 }]) assert.ok(isKnown(code(l)), JSON.stringify(l)); for (const l of [{}, { speed: 9000 }, { level: 8 }, { incline: 20 }]) assert.ok(!isKnown(code(l)), JSON.stringify(l)); assert.ok(!isKnown(null)); assert.ok(!isKnown(code({ secs: 60 }, {})));
  // Quitando cualquiera de los tres, los otros dos lo devuelven.
  fc.assert(fc.property(int(1, 1_000_000), int(1, 86_400), (dist, secs) => {
    const { speed } = solve(leg({ dist, secs })); assert.ok(speed); const near = (/** @type {number | null} */ a, /** @type {number} */ b) => assert.ok(a !== null && Math.abs(a - b) <= b * 1e-9, `${a} y ${b}`);
    near(solve(leg({ dist, speed })).secs, secs); near(solve(leg({ secs, speed })).dist, dist);
  }), RUNS);
});
test('T28-C1 · al escribir un tercer dato, la distancia escrita no cambia sola, y nunca se guardan los tres', () => {
  const by = (/** @type {Partial<Leg>} */ l, /** @type {LegField} */ f, /** @type {number | null} */ n) => encodeLegs([put(leg(l), f, n)]);
  assert.equal(by({ dist: 5000, secs: 1800 }, 'speed', 12_000), 'd5000v12000'); assert.equal(by({ dist: 5000, speed: 10_000 }, 'secs', 1500), 'd5000t1500'); assert.equal(by({ secs: 1800, speed: 10_000 }, 'dist', 6000), 'd6000v10000');
  assert.equal(by({ dist: 5000, secs: 1800 }, 'secs', 1500), 'd5000t1500'); assert.equal(by({ dist: 5000, secs: 1800 }, 'secs', null), 'd5000'); assert.equal(by({ dist: 5000 }, 'dist', null), '_'); assert.equal(by({ dist: 5000, secs: 1800 }, 'incline', 0), 'd5000t1800i0'); assert.equal(by({ dist: 5000, incline: 10 }, 'incline', null), 'd5000');
  const field = fc.constantFrom(.../** @type {LegField[]} */ (['dist', 'secs', 'speed'])); fc.assert(fc.property(fc.array(fc.tuple(field, maybe(int(100, 80_000))), { maxLength: 12 }), (steps) => {
    let l = emptyLeg(); for (const [f, n] of steps) { const before = l.dist; l = put(l, f, n); assert.ok(isLegs(encodeLegs([l])), encodeLegs([l])); assert.equal(l[f], n); if (f !== 'dist') assert.equal(l.dist, before); }
  }), RUNS);
});

test('T28-C2 · cuatro vueltas de 7:30 a 10 km/h y 2:30 a 12 son 40:00, 7 km y 10,5 km/h de media', () => {
  const t = totals(Array(4).fill(LAP)); assert.deepEqual(t, { dist: 7000, secs: 2400, speed: 10_500, climb: 0, noDist: 0, noSecs: 0 }); assert.equal(`${clock(t.secs)}, ${distText(t.dist)}, ${speedText(Number(t.speed), 'treadmill')}`, '40:00, 7 km, 10,5 km/h');
  // Cada vuelta puede ser distinta: la tercera a 12,5 y la cuarta sin el tramo rápido.
  assert.deepEqual(totals([LAP, LAP, code({ secs: 450, speed: 10_000 }, { secs: 150, speed: 12_500 }), code({ secs: 450, speed: 10_000 })]), { dist: 1750 * 2 + 1250 + 521 + 1250, secs: 2250, speed: 10_433, climb: 0, noDist: 0, noSecs: 0 });
  // 6 × 400 m en 1:30 con 1:00 andando sin saber cuánto: la distancia es la que se sabe, y no hay media.
  assert.deepEqual(totals(Array(6).fill(code({ dist: 400, secs: 90 }, { secs: 60 }))), { dist: 2400, secs: 900, speed: null, climb: 0, noDist: 6, noSecs: 0 }); assert.deepEqual(totals([km5, code({ dist: 3000, secs: 900, climb: 40 })]), { dist: 8000, secs: 900, speed: null, climb: 40, noDist: 0, noSecs: 1 });
  assert.deepEqual(totals([]), { dist: 0, secs: 0, speed: null, climb: 0, noDist: 0, noSecs: 0 });
  // No se pierden metros por redondear cada tramo: a 9,7 km/h, 100 s son 269,44 m.
  assert.equal(totals(Array(30).fill(code({ secs: 100, speed: 9700 }))).dist, 8083);
  fc.assert(fc.property(fc.array(fc.array(fc.tuple(int(1, 3600), int(1000, 20_000)), { minLength: 1, maxLength: 10 }), { minLength: 1, maxLength: 30 }), (laps) => {
    const r = totals(laps.map((l) => code(...l.map(([secs, speed]) => ({ secs, speed }))))), flat = laps.flat(), secs = flat.reduce((a, [s]) => a + s, 0), dist = flat.reduce((a, [s, v]) => a + s * v, 0) / 3600; assert.equal(r.secs, secs); assert.ok(Math.abs(r.dist - dist) <= 0.5001); assert.ok(Math.abs(Number(r.speed) - (dist / secs) * 3600) <= 0.5001);
  }), RUNS);
});

test('T28-C3 · la velocidad y los ritmos son el mismo dato: pasar de uno a otro no lo cambia', () => {
  /** @type {[Cardio, string, number, string][]} */
  const cases = [['treadmill', '10,5', 10_500, '10,5 km/h'], ['treadmill', '12.25', 12_250, '12,3 km/h'], ['outdoor', '5:00', 12_000, '5:00 min/km'], ['outdoor', '5:43', 10_496, '5:43 min/km'], ['outdoor', '6', 10_000, '6:00 min/km'], ['rowing', '2:05', 14_400, '2:05 por 500 m'], ['swimming', '1:50', 3273, '1:50 por 100 m']];
  for (const [kind, text, v, shown] of cases) { assert.equal(readLeg(text, 'speed', kind), v, text); assert.equal(speedText(v, kind), shown); }
  const paces = /** @type {[Cardio, 'km' | '500' | '100', number][]} */ ([['outdoor', 'km', 1800], ['rowing', '500', 1200], ['swimming', '100', 599]]);
  fc.assert(fc.property(fc.constantFrom(...paces), fc.double({ min: 0, max: 1, noNaN: true }), ([kind, pace, max], r) => { const s = Math.round(30 + r * (max - 30)), v = readLeg(clock(s), 'speed', kind); assert.ok(v, `${s} s`); assert.equal(Math.round(flip(v, pace)), s); assert.equal(showLeg(v, 'speed', kind), clock(s)); }), RUNS);
  // De km/h a ritmo y vuelta, por cualquiera de los tres, es la misma velocidad.
  fc.assert(fc.property(int(1000, 60_000), fc.constantFrom(...paces), (v, [, pace]) => assert.equal(Math.round(flip(flip(v, pace), pace)), v)), RUNS); fc.assert(fc.property(int(10, 6000), (n) => assert.equal(readLeg(showLeg(n * 10, 'speed', 'treadmill'), 'speed', 'treadmill'), n * 10)), RUNS);
});

test('T28-C4 · cada tipo admite solo sus datos, y los imposibles no valen', () => {
  const all = leg({ dist: 1000, secs: 300, speed: null, incline: 15, climb: 20, level: 7 }), kept = (/** @type {Cardio} */ k) => encodeLegs([only(all, k)]);
  assert.deepEqual(KINDS.map((k) => [k, kept(k)]), [['treadmill', 'd1000t300i15'], ['outdoor', 'd1000t300c20'], ['cycling', 'd1000t300c20'], ['bike', 'd1000t300l7'], ['elliptical', 'd1000t300l7'], ['rowing', 'd1000t300l7'], ['swimming', 'd1000t300'], ['skating', 'd1000t300c20'], ['other', 't300l7']]);
  for (const v of ['_', 'd1', 'd1000000', 't1', 't86400', 'v100', 'v150000', 'i0', 'i400', 'c0', 'c20000', 'l0', 'l99', 'd5000t1800i10c50l8', 't450v10000+t150v12000', '_+_', Array(10).fill('t60').join('+')]) assert.ok(isLegs(v), v);
  for (const v of ['', 'd', 'd0', 'd1000001', 't0', 't86401', 'v99', 'v150001', 'i401', 'i-5', 'c20001', 'l100', 'd05', 'd1.5', 'd1e3', 't300d1000', 'd1d2', 'x5', 'D5', ' d5', 'd5 ', '+', 'd5+', '__', 'd5000t1800v10000', Array(11).fill('t60').join('+'), null, 5, undefined, ['d5']]) assert.ok(!isLegs(v), String(v));
  assert.ok(isPlan(km5) && isPlan(Array(30).fill(LAP).join(';')) && isPlan(Array(30).fill(Array(10).fill('d999999t86399i399c19999l98').join('+')).join(';'))); for (const p of [Array(31).fill('t60').join(';'), 't60;', 't60;60000:10:', '60000:10:;t60', 'd0', ';']) assert.ok(!isPlan(p), p);
  for (const k of [...KINDS, 'weight']) assert.equal(isCardio(k), k !== 'weight'); for (const k of ['toString', '', null, undefined, 3]) assert.ok(!isCardio(k)); assert.equal(MEASURES.treadmill, 'Cardio · Cinta');
  const any = fc.record({ dist: maybe(int(1, 1e6)), secs: maybe(int(1, 86_400)), speed: fc.constant(null), incline: maybe(int(0, 400)), climb: maybe(int(0, 20_000)), level: maybe(int(0, 99)) }, { noNullPrototype: true });
  fc.assert(fc.property(fc.array(any, { minLength: 1, maxLength: 10 }), (l) => { const t = encodeLegs(l); assert.ok(isLegs(t), t); assert.deepEqual(decodeLegs(t), l); }), RUNS); assert.deepEqual(decodeLegs('no vale'), [emptyLeg()]); assert.deepEqual(decodeLegs(null), [emptyLeg()]);
});
test('T28-C4 · lo que se escribe a mano: se entiende o se rechaza, y se vuelve a enseñar igual', () => {
  /** @type {[LegField, Cardio, [string, number | null | undefined][]][]} */
  const cases = [['dist', 'treadmill', [['5', 5000], ['5,25', 5250], ['0.4', 400], ['42,195', 42_195], [' ', null], ['0', null], ['1000', 1e6], ['1001', undefined], ['5 km', undefined], ['-5', undefined], ['5,2,5', undefined]]], ['dist', 'swimming', [['1500', 1500], ['25', 25], ['1,5', 2], ['2000000', undefined]]],
    ['secs', 'treadmill', [['30', 1800], ['7:30', 450], ['0:45', 45], ['90:00', 5400], ['1:02:00', 3720], ['1:62:00', undefined], ['7:3', undefined], ['7:60', undefined], ['7,30', 450], ['7.05', 425], ['7,5', 450], ['0,5', 30], ['1,02,00', 3720], ['7,60', undefined], ['7,', undefined], [',5', undefined], ['1440', 86_400], ['1441', undefined], ['0', null], ['media hora', undefined]]],
    ['speed', 'treadmill', [['10', 10_000], ['10,5', 10_500], ['0', null], ['151', undefined]]], ['speed', 'outdoor', [['5:30', 10_909], ['5,30', 10_909], ['5,5', 10_909], ['30:00', 2000], ['30:01', undefined], ['0:01', undefined], ['0', null]]], ['speed', 'swimming', [['9:59', 601], ['10:00', undefined]]], ['incline', 'treadmill', [['1,5', 15], ['0', 0], ['40', 400], ['41', undefined]]], ['climb', 'outdoor', [['120', 120], ['0', 0], ['20001', undefined]]], ['level', 'bike', [['8', 8], ['0', 0], ['100', undefined]]]];
  for (const [f, k, l] of cases) for (const [text, want] of l) assert.equal(readLeg(text, f, k), want, `${f}, ${k}: «${text}»`);
  /** @type {[number | null | undefined, LegField, Cardio, string][]} */
  const shown = [[5250, 'dist', 'treadmill', '5,25'], [5273.4, 'dist', 'treadmill', '5,273'], [1500, 'dist', 'rowing', '1500'], [450, 'secs', 'bike', '7:30'], [3720, 'secs', 'bike', '1:02:00'], [10_499.6, 'speed', 'treadmill', '10,5'], [15, 'incline', 'treadmill', '1,5'], [8, 'level', 'bike', '8'], [120, 'climb', 'outdoor', '120'], [null, 'dist', 'bike', ''], [undefined, 'secs', 'bike', '']];
  for (const [n, f, k, want] of shown) assert.equal(showLeg(n, f, k), want, `${f}, ${k}: ${n}`);
  for (const k of KINDS) for (const f of CARDIO[k].fields) { let n = /** @type {number | null} */ (null); for (let i = 0; i < 40; i++) { n = nudge(n, f, k, i % 7 === 6 ? -1 : 1); assert.ok(n !== null && isLegs(code({ [f]: n })), `${k}, ${f}: ${n}`); assert.equal(readLeg(showLeg(n, f, k), f, k), n, `${k}, ${f}: ${n}`); } for (let i = 0; i < 400 && n; i++) { n = nudge(n, f, k, -1); if (n !== null) assert.ok(isLegs(code({ [f]: n })), `${k}, ${f}: ${n}`); } }
  assert.deepEqual([nudge(null, 'dist', 'treadmill', 1), nudge(5270, 'dist', 'treadmill', 1), nudge(5270, 'dist', 'treadmill', -1), nudge(500, 'dist', 'treadmill', -1), nudge(null, 'dist', 'treadmill', -1), nudge(1800.4, 'secs', 'bike', 1), nudge(0, 'incline', 'treadmill', -1), nudge(12_000, 'speed', 'outdoor', -1)], [500, 5500, 5000, null, null, 1860, 0, 12_203]);
});

test('el cardio se lee con palabras, de seguido y por intervalos', () => {
  /** @type {[string[], Cardio, string][]} */
  const cases = [[[km5], 'treadmill', '5 km'], [[code({ dist: 5000, secs: 1800, incline: 10 })], 'treadmill', '5 km · 30:00 · 10 km/h · al 1 %'], [[code({ secs: 1200, level: 8 })], 'bike', '20:00 · nivel 8'], [[code({ dist: 8000, secs: 1200 })], 'bike', '8 km · 20:00'], [[code({ dist: 6000, secs: 1980, climb: 45 })], 'outdoor', '6 km · 33:00 · 5:30 min/km · 45 m de desnivel'], [[code({ dist: 2000, secs: 480 })], 'rowing', '2.000 m · 8:00 · 2:00 por 500 m'], [['_'], 'treadmill', 'Sin apuntar'], [[], 'treadmill', 'Sin apuntar'],
    [Array(4).fill(LAP), 'treadmill', '4 × (7:30 a 10 + 2:30 a 12 km/h)'], [[LAP], 'treadmill', '7:30 a 10 + 2:30 a 12 km/h'], [[LAP, LAP, km5], 'treadmill', '2 × (7:30 a 10 + 2:30 a 12 km/h) · 5 km'], [Array(8).fill(code({ dist: 400, secs: 90 })), 'outdoor', '8 × 400 m en 1:30'], [Array(6).fill(code({ secs: 120, level: 6 }, { secs: 60, level: 12 })), 'bike', '6 × (2:00 a nivel 6 + 1:00 a nivel 12)'],
    [Array(5).fill(code({ secs: 180, speed: 12_000, incline: 20 }, { secs: 120 })), 'treadmill', '5 × (3:00 a 12 km/h al 2 % + 2:00)'], [Array(3).fill(code({ dist: 1000, speed: 12_000, climb: 30 }, {})), 'outdoor', '3 × (1 km a 5:00 min/km, 30 m de desnivel + ?)'], [Array(2).fill(code({ secs: 60, level: 3, climb: 5 })), 'other', '2 × 1:00 a nivel 3, 5 m de desnivel']];
  for (const [laps, kind, want] of cases) { const rows = laps.map((legs) => ({ weight: null, reps: null, secs: null, legs })); assert.equal(lapsText(laps, kind), want); assert.equal(setsText(rows, kind), want); if (rows.length === 1) assert.equal(loadText(rows[0], kind), want); }
  assert.equal(loadText({ weight: null, reps: null, secs: null }, 'treadmill'), 'Sin apuntar'); assert.ok(!isReady({ weight: null, reps: null, secs: 30 }, 'treadmill')); assert.ok(isReady({ weight: null, reps: null, secs: null, legs: km5 }, 'treadmill'));
});

test('los tramos se cambian, se añaden y se quitan, y las vueltas se ponen de golpe', () => {
  assert.equal(editLeg(LAP, 1, (l) => put(l, 'speed', 13_000)), 't450v10000+t150v13000'); assert.equal(editLeg(km5, 1, () => emptyLeg()), km5); assert.equal(addLeg(km5), `${km5}+_`); assert.equal(addLeg(Array(10).fill('t60').join('+')), Array(10).fill('t60').join('+')); assert.equal(dropLeg(LAP, 0), 't150v12000'); assert.equal(dropLeg(km5, 0), km5);
  const rows = (/** @type {string[]} */ ...l) => l.map((legs) => ({ legs })); assert.deepEqual([rows(km5), rows('_'), rows(LAP), rows(km5, km5), []].map(isSteady), [true, true, false, false, false]);
  const item = { id: 'item-1', session: 'ses-1', exercise: 'andar', order: 0, plan: `${LAP};${LAP}` }, card = (/** @type {number[]} */ ...slots) => cardsOf('ses-1', [item], slots.map((slot) => ({ id: `set-${slot}`, item: 'item-1', slot, at: 1, weight: null, reps: null, secs: null, legs: LAP })))[0], plan = (/** @type {any[]} */ l) => (l.length ? l[0].changes.plan.split(';').length : 0);
  assert.deepEqual([resize(card(), 6), resize(card(), 1), resize(card(), 0), resize(card(), 99), resize(card(), 2), resize(card(0, 1), 1), resize(card(0, 3), 1)].map(plan), [6, 1, 1, 30, 0, 0, 4]);
  assert.deepEqual(reshape(card(0), km5), [{ do: 'edit', id: 'item-1', changes: { plan: km5 } }, { do: 'delete', id: 'set-0' }]); assert.deepEqual(reshape(card(), item.plan), []);
});
test('las vueltas se apuntan, se corrigen y se quitan igual que las series', () => {
  const item = { id: 'item-1', session: 'ses-1', exercise: 'andar', order: 0, plan: `${LAP};${LAP}` }, view = (/** @type {any[]} */ sets, it = item) => cardsOf('ses-1', [it], sets)[0], c = view([]); assert.deepEqual(c.rows.map((r) => [r.slot, r.id, r.legs]), [[0, null, LAP], [1, null, LAP]]);
  assert.deepEqual(log(c, [c.rows[0]], 7), [{ do: 'create', entity: 'set', fields: { item: 'item-1', slot: 0, at: 7, legs: LAP } }]); const one = view([{ id: 'set-1', item: 'item-1', slot: 0, at: 7, legs: km5 }]); assert.deepEqual(one.rows[0], { slot: 0, id: 'set-1', at: 7, weight: null, reps: null, secs: null, legs: km5 }); assert.ok(!isFull(one));
  assert.deepEqual(change(one, one.rows, 'legs', () => 't60'), [{ do: 'edit', id: 'item-1', changes: { plan: `${LAP};t60` } }, { do: 'edit', id: 'set-1', changes: { legs: 't60' } }]); assert.deepEqual(unlog(one, one.rows), [{ do: 'edit', id: 'item-1', changes: { plan: `${km5};${LAP}` } }, { do: 'delete', id: 'set-1' }]);
  assert.deepEqual(addRow(c), [{ do: 'edit', id: 'item-1', changes: { plan: [LAP, LAP, LAP].join(';') } }]); assert.deepEqual(removeRow(one, one.rows[1]), [{ do: 'edit', id: 'item-1', changes: { plan: LAP } }]);
  // La primera vez sale vacío, y si el ejercicio se medía de otra forma, lo de antes no vale.
  assert.equal(planFor(undefined, 'treadmill'), '_'); assert.equal(planFor(undefined, 'treadmill', LAP), LAP); const past = (/** @type {string} */ plan) => /** @type {any} */ ({ plan }); assert.equal(planFor(past(km5), 'treadmill', LAP), km5); assert.equal(planFor(past(km5), 'weight'), ':10:;:10:;:10:'); assert.equal(planFor(past('60000:10:'), 'bike'), '_'); assert.equal(planFor(past('60000:10:'), 'weight'), '60000:10:');
  assert.equal(encodePlan([...decodePlan('60000:10:'), ...decodePlan(km5)]), `_;${km5}`); assert.deepEqual(rowsOf({ plan: km5 }, []).map((r) => r.legs), [km5]);
});

const H = 3_600_000, MON = new Date(2026, 5, 15, 18).getTime(), X = /** @type {Record<string, any>} */ ({ banca: { id: 'banca', name: 'Press de banca', muscles: ['chest'], secondary: ['triceps'], measure: 'weight', common: 2 }, cinta: { id: 'cinta', name: 'Correr en cinta', muscles: ['quadriceps'], secondary: ['calves'], measure: 'treadmill', common: 2 }, remo: { id: 'remo', name: 'Remo', muscles: ['lats'], secondary: ['biceps'], measure: 'rowing', common: 2 } });
/** Sesiones hechas: día desde el lunes y series de cada ejercicio. @param {[number, Record<string, number>][]} list */
function did(list) {
  const sessions = list.map(([d], i) => ({ id: `s${i}`, name: '', start: MON + d * 24 * H, end: MON + d * 24 * H + H })), items = list.flatMap(([, l], i) => Object.keys(l).map((x, k) => ({ id: `s${i}-${k}`, session: `s${i}`, exercise: x, order: k, plan: isCardio(X[x].measure) ? LAP : '::' })));
  const sets = list.flatMap(([d, l], i) => Object.entries(l).flatMap(([x, n], k) => Array.from({ length: n }, (_, slot) => ({ id: `s${i}-${k}-${slot}`, item: `s${i}-${k}`, slot, at: MON + d * 24 * H + slot, ...(isCardio(X[x].measure) ? { weight: null, reps: null, secs: null, legs: LAP } : { weight: 60_000, reps: 10, secs: null }) }))));
  return { sessions, items, sets, by: setsOf(sets), exercise: (/** @type {string} */ id) => X[id] ?? null };
}
test('T28-C6 · el cardio no suma series en ningún músculo ni cambia el mapa, el aviso, las recomendaciones, el análisis ni las metas', () => {
  /** @type {[number, Record<string, number>][]} */
  const lift = Array.from({ length: 5 }, (_, k) => /** @type {[number, Record<string, number>]} */ ([-7 * k, { banca: 4 }])), run = /** @type {typeof lift} */ (Array.from({ length: 9 }, (_, k) => [-3 * k - 1, { cinta: 4, remo: 2 }])), both = /** @type {typeof lift} */ (lift.map(([d, l]) => [d, { ...l, cinta: 3 }]));
  const now = MON + 2 * H, plain = did(lift), mixed = did([...both, ...run]); assert.deepEqual(muscleSeries([[X.cinta, 4], [X.remo, 2], [X.banca, 2]]), { chest: 2, triceps: 1 });
  const map = (/** @type {ReturnType<typeof did>} */ l) => coverage({ ...l, id: 'prep', planned: () => [[X.banca, 3], [X.cinta, 5]], templates: [], perWeek: 3, now }); assert.deepEqual(map(mixed), map(plain)); assert.equal(map(plain).find((m) => m.m === 'quadriceps')?.total, 0);
  assert.deepEqual(lately({ ...mixed, now }), lately({ ...plain, now })); assert.deepEqual(planned([[[X.banca, 4], [X.remo, 5]], [[X.cinta, 4]]], 2), planned([[[X.banca, 4]]], 1), 'la sesión de cardio ocupa su día del grupo, y no suma series'); assert.deepEqual(lately({ ...did(run), now }), lately({ ...did([]), now }), 'solo con cardio aún no hay nada que analizar');
  const list = [X.banca, X.cinta, X.remo].map((x) => ({ ...x, secondary: [], own: false, archived: false })); assert.deepEqual(offer(list, new Map(), {}, ['quadriceps', 'lats', 'chest']).more.map((x) => x.id), ['banca']); assert.deepEqual(offer(list, new Map([['cinta', { times: 1, last: 1 }]]), {}, ['quadriceps']).used.map((x) => x.id), ['cinta'], 'si ya lo has usado, sí sale');
  const past = [40, 30, 20, 10, 1].map((d) => ({ session: { id: `d${d}`, name: '', start: now - d * 24 * H, end: now - d * 24 * H + H }, item: /** @type {any} */ ({}), rows: /** @type {any[]} */ ([{ slot: 0, id: 'x', at: 1, weight: null, reps: null, secs: null, legs: km5 }]), plan: km5 })); assert.deepEqual(stalled([{ measure: /** @type {const} */ ('treadmill'), past }], now), []);
});
test('T28-C6 · una sesión solo de cardio no cuenta para la meta de sesiones por semana, y con pesas sí', () => {
  const goal = /** @type {const} */ ({ id: 'meta', type: 'sessions', count: 2, from: weekStart(MON) }), value = (/** @type {Parameters<typeof did>[0]} */ ...l) => check(goal, did(l), MON + 4 * 24 * H).value;
  assert.equal(value([0, { banca: 3 }], [1, { cinta: 4 }], [2, { remo: 1 }]), 1); assert.equal(value([0, { banca: 3 }], [1, { cinta: 4, banca: 1 }]), 2); assert.equal(value([1, { cinta: 4 }]), 0);
  const muscle = check({ id: 'm', type: 'muscle', muscle: 'quadriceps', count: 4, from: weekStart(MON) }, did([[0, { cinta: 8 }]]), MON + H); assert.deepEqual([muscle.value, muscle.hits], [0, []]);
});

test('T35-C6 · de una ruta se apuntan la distancia, el tiempo y la subida, siempre dentro de lo que se admite', () => {
  assert.equal(legsOf({ dist: 8020, secs: 2590, up: 64 }), 'd8020t2590c64'); assert.equal(legsOf({ dist: 8020.4, secs: 2590.4, up: 0 }), 'd8020t2590', 'en llano no se apunta desnivel'); assert.equal(legsOf({ dist: 0, secs: 600, up: 0 }), 't600', 'sin GPS queda el tiempo');
  fc.assert(fc.property(fc.double({ min: 0, max: 5e6, noNaN: true }), fc.double({ min: 0, max: 5e5, noNaN: true }), fc.double({ min: 0, max: 5e4, noNaN: true }), (dist, secs, up) => isLegs(legsOf({ dist, secs, up }))));
});
test('T35-C8 · se graba lo que se hace al aire libre, y nada más', () => { assert.deepEqual(Object.keys(CARDIO).filter(isOutside), ['outdoor', 'cycling', 'skating']); assert.equal(isOutside('weight'), false); assert.equal(isOutside(undefined), false); });
