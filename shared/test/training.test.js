import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isReady, kg, loadText, readValue, setsText, showValue, stepOf } from '../src/load.js';
import { decodePlan } from '../src/plan.js';
import { IDLE, activeOf, add, addRow, begin, cardsOf, change, drop, endOf, isForgotten, isFull, joinOpen, log, logRoute, move, newRoute, nextOf, pastOf, planFor, recent, reclimb, record, removeRow, setsOf, unlog, whole } from '../src/training.js';
import { ago, daysBetween, duration } from '../src/when.js';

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

test('T09-C4 · se entiende «57,5» y «57.5», y lo que no tiene sentido se descarta', () => {
  for (const x of ['57,5', '57.5', ' 57,50 ']) assert.equal(readValue(x, 'weight'), 57500);
  assert.equal(readValue('0', 'weight'), 0); assert.equal(readValue('1000', 'weight'), 1_000_000); assert.equal(readValue('', 'weight'), null); for (const x of ['abc', '-5', '57,5,5', '1e3', '1000,5', '5 kg', '12345']) assert.equal(readValue(x, 'weight'), undefined, x);
  assert.equal(readValue('12', 'reps'), 12); for (const x of ['1,5', '1000', '1:30']) assert.equal(readValue(x, 'reps'), undefined, x);
  assert.equal(readValue('1:30', 'secs'), 90); assert.equal(readValue('90', 'rest'), 90); assert.equal(readValue('1:75', 'secs'), undefined); assert.equal(readValue('3601', 'rest'), undefined);
  assert.equal(showValue(57500, 'weight'), '57,5'); assert.equal(showValue(90, 'rest'), '90'); assert.equal(showValue(null, 'reps'), ''); assert.equal(showValue(undefined, 'rest'), '');
  assert.deepEqual([stepOf('weight', 'barra'), stepOf('weight', 'mancuernas'), stepOf('weight', 'polea'), stepOf('weight', 'maquina'), stepOf('reps', ''), stepOf('secs', ''), stepOf('rest', '')], [2500, 2000, 5000, 5000, 1, 5, 15]);
});
test('las series seguidas se resumen sin repetir el peso', () => {
  assert.equal(setsText([L(60000, 10), L(60000, 8), L(62500, 6)], 'weight'), '60 kg × 10, 8 · 62,5 kg × 6'); assert.equal(setsText([L(null, 10)], 'weight'), '10 repeticiones'); assert.equal(setsText([L(null, 12), L(null, null)], 'reps'), '12, ? repeticiones'); assert.equal(setsText([L(null, 1)], 'reps'), '1 repetición'); assert.equal(setsText([L(5000, null, 45), L(5000, null, 30)], 'time'), '45, 30 s con 5 kg');
});
/** Aplica los cambios sobre un ejercicio, como haría el motor. */
function apply(/** @type {any} */ i, /** @type {any[]} */ sets, /** @type {any[]} */ changes) {
  let it = i, l = sets, n = 0;
  for (const c of changes) { if (c.do === 'create') l = [...l, { id: `n${++n}`, ...c.fields }]; else if (c.do === 'delete') l = l.filter((s) => s.id !== c.id); else if (c.id === i.id) it = { ...it, ...c.changes }; else l = l.map((s) => (s.id === c.id ? { ...s, ...c.changes } : s)); }
  return cardsOf('s1', [it], l)[0];
}
const see = (/** @type {any} */ c) => c.rows.map((/** @type {any} */ r) => `${r.id ? '✓' : ''}${r.weight / 1000}×${r.reps}`).join(' ');

test('T09-C3 · «Todas» cambia todas las series y un número, solo esa, estén hechas o no', () => {
  const i = item('a'), s = [done('d', 'a', 0)], [c] = cardsOf('s1', [i], s);
  assert.equal(see(apply(i, s, change(c, c.rows, 'weight', () => 65000))), '✓65×10 65×10 65×8'); assert.equal(see(apply(i, s, change(c, [c.rows[1]], 'weight', (v) => Number(v) + 2500))), '✓60×10 62.5×10 60×8'); assert.equal(see(apply(i, s, change(c, [c.rows[0]], 'reps', () => 7))), '✓60×7 60×10 60×8');
});
test('desmarcar conserva lo escrito, también en una serie apuntada de más', () => {
  const i = item('a'), s = [done('d', 'a', 0, 65000, 6), done('e', 'a', 3, 40000, 20)], [c] = cardsOf('s1', [i], s); assert.equal(see(c), '✓65×6 60×10 60×8 ✓40×20'); assert.equal(see(apply(i, s, unlog(c, c.rows))), '65×6 60×10 60×8 40×20');
});
test('añadir y quitar series mantiene cada una con lo suyo', () => {
  const i = item('a'), s = [done('d', 'a', 0), done('e', 'a', 2, 70000, 5)], [c] = cardsOf('s1', [i], s); assert.equal(see(apply(i, s, addRow(c))), '✓60×10 60×10 ✓70×5 70×5');
  assert.equal(see(apply(i, s, removeRow(c, c.rows[1]))), '✓60×10 ✓70×5'); assert.equal(see(apply(i, s, removeRow(c, c.rows[0]))), '60×10 ✓70×5'); assert.equal(see(apply(i, s, removeRow(c, c.rows[2]))), '✓60×10 60×10');
  const twin = [done('d', 'a', 0), done('e', 'a', 0, 50000)], [t] = cardsOf('s1', [i], twin); assert.equal(see(t), '✓60×10 ✓50×10 60×10 60×8'); assert.equal(see(apply(i, twin, removeRow(t, t.rows[0]))), '✓50×10 60×10 60×8');
  const full = item('a', 0, Array(30).fill('1:1:').join(';')); assert.deepEqual(addRow(cardsOf('s1', [full], [])[0]), []); assert.equal(decodePlan(full.plan).length, 30);
});
test('T09-C6 · el histórico de un ejercicio va de lo más nuevo a lo más antiguo, solo con lo hecho', () => {
  const ses = [{ id: 'v', name: 'a', start: 10, end: 20 }, { id: 'n', name: 'b', start: 30, end: 40 }, { id: 's1', name: 'c', start: 50 }], items = [item('a', 0, '1:1:', 'v'), item('b', 0, '1:1:;1:1:', 'n'), item('c', 0, '1:1:', 's1'), { ...item('d', 0, '1:1:', 'n'), exercise: 'c-otro' }, item('e', 1, '1:1:', 'n'), item('f', 0, '1:1:', 'no-ha-llegado')];
  const by = setsOf([done('1', 'a', 0), done('2', 'b', 0, 61000), done('3', 'c', 0), done('4', 'd', 0), done('5', 'f', 0)]); assert.deepEqual(pastOf('c-x', ses, items, by, 's1').map((p) => [p.session.id, p.rows.map((r) => r.weight)]), [['n', [61000]], ['v', [60000]]]); assert.equal(pastOf('c-x', ses, items, by).length, 3);
  assert.deepEqual(pastOf('c-x', ses, items, setsOf([done('2', 'b', 0), done('6', 'e', 0)])).map((p) => p.item.id), ['b', 'e']);
});

const H = 3_600_000, ses = (/** @type {string} */ id, /** @type {number} */ start, /** @type {number | null} */ end = null, name = id) => ({ id, name, start, end });
test('T10-C5 · una sesión olvidada no se guarda con horas de más', () => {
  const s = ses('s1', 10 * H), at = (/** @type {number} */ h) => ({ ...done('d', 'a', 0), at: h * H });
  assert.ok(!isForgotten(s, [at(11)], 15 * H)); assert.ok(isForgotten(s, [at(11)], 15 * H + 1)); assert.ok(isForgotten(s, [], 10 * H + IDLE + 1)); assert.ok(!isForgotten(s, [at(13), at(11)], 16 * H));
  assert.equal(endOf(s, [at(11)], 12 * H), 12 * H); assert.equal(endOf(s, [at(10.5), at(11)], 34 * H), 11 * H); assert.equal(endOf(s, [], 34 * H), 10 * H); assert.equal(endOf(s, [], 9 * H), 10 * H, 'con la hora del móvil atrasada no termina antes de empezar');
});
test('empezar crea la sesión con sus ejercicios, y lo previsto es lo de la última vez entero', () => {
  assert.deepEqual(begin({ id: 'nueva', name: 'Pierna', start: 5 }, [{ exercise: 'c-x', plan: '1:1:', rest: 90 }, { exercise: 'c-y', plan: '::30' }]), [{ do: 'create', entity: 'session', id: 'nueva', fields: { name: 'Pierna', start: 5 } }, { do: 'create', entity: 'item', fields: { session: 'nueva', exercise: 'c-x', order: 0, plan: '1:1:', rest: 90 } }, { do: 'create', entity: 'item', fields: { session: 'nueva', exercise: 'c-y', order: 1, plan: '::30' } }]);
  assert.equal(/** @type {any} */ (begin({ id: 'n', name: 'x', start: 1, template: 'tpl1' }, [])[0]).fields.template, 'tpl1'); assert.equal(/** @type {any} */ (add('s', [{ exercise: 'c-x', plan: '1:1:' }], 7)[0]).fields.order, 7);
  const [p] = pastOf('c-x', [ses('s1', 1, 2)], [item('a')], setsOf([done('d', 'a', 0, 65000, 9)])); assert.equal(planFor(p, 'weight'), '65000:9:;60000:10:;60000:8:'); assert.equal(planFor(undefined, 'weight', '5:5:'), '5:5:'); assert.equal(planFor(undefined, 'weight'), ':10:;:10:;:10:'); assert.equal(planFor(undefined, 'time'), '::30;::30;::30');
});
test('T10-C4 · dos sesiones empezadas a la vez sin conexión se quedan en una, sin perder series', () => {
  const items = [item('a', 0, '1:1:', 'una'), item('b', 1, '1:1:', 'una'), item('c', 3, '1:1:', 'dos')], sets = [{ ...done('d', 'b', 0), at: 11 * H }, { ...done('e', 'c', 0), at: 11 * H }];
  assert.deepEqual(joinOpen([ses('una', 10 * H), ses('dos', 10.5 * H)], items, sets), [{ do: 'edit', id: 'b', changes: { session: 'dos', order: 4 } }, { do: 'delete', id: 'a' }, { do: 'delete', id: 'una' }, { do: 'edit', id: 'dos', changes: { start: 10 * H } }]);
  assert.deepEqual(joinOpen([ses('una', 10 * H), ses('dos', 40 * H)], items, sets), [{ do: 'edit', id: 'una', changes: { end: 11 * H } }], 'la de otro día se cierra en su última serie');
  assert.deepEqual(joinOpen([ses('una', 10 * H), ses('dos', 40 * H)], items, []), [{ do: 'delete', id: 'a' }, { do: 'delete', id: 'b' }, { do: 'delete', id: 'una' }]); assert.deepEqual(joinOpen([], [], []), []); assert.deepEqual(joinOpen([ses('una', 1), ses('dos', 0, 9)], items, sets), []);
  assert.deepEqual(joinOpen([ses('uno', 5 * H), ses('tres', 9 * H), ses('dos', 9 * H)], [], []), [{ do: 'delete', id: 'uno' }, { do: 'delete', id: 'tres' }]);
});
test('para repetir salen las últimas, una por nombre', () => {
  assert.deepEqual(recent([ses('a', 1, 2, 'Pierna'), ses('b', 5, 6, 'Pierna'), ses('c', 3, 4, 'Empuje'), ses('d', 9, null, 'Tirón'), ses('e', 0, 1, 'Otra')], 2).map((s) => s.id), ['b', 'c']); assert.deepEqual(drop([]), []);
});
test('las duraciones y los días se dicen como se hablan', () => {
  assert.deepEqual([0, 59_999, 52 * 60_000, H, 65 * 60_000, -5].map(duration), ['0 min', '0 min', '52 min', '1 h', '1 h 5 min', '0 min']);
  const at = (/** @type {number} */ m, /** @type {number} */ d, h = 12) => new Date(2026, m, d, h).getTime(), now = at(5, 20, 0); assert.deepEqual([at(5, 20), at(5, 19, 23), at(5, 17), at(5, 7), at(5, 6), at(3, 25), at(2, 1), at(5, 21)].map((x) => ago(x, now)), ['Hoy', 'Ayer', 'Hace 3 días', 'Hace 13 días', 'Hace 2 semanas', 'Hace 8 semanas', 'Hace 3 meses', 'Hoy']);
  assert.equal(daysBetween(at(2, 28), at(2, 30)), 2); assert.equal(daysBetween(at(9, 24, 0), at(9, 26, 23)), 2);
});
test('T20-C2 · el ejercicio que se empieza va detrás del último terminado', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'], items = ids.map((id, i) => item(id, i, '1:1:;1:1:')), full = (/** @type {string[]} */ ...l) => l.flatMap((i) => [done(`${i}0`, i, 0), done(`${i}1`, i, 1)]);
  const after = (/** @type {string} */ id, /** @type {any[]} */ sets) => {
    const cards = cardsOf('s1', items, sets), c = /** @type {any} */ (cards.find((x) => x.item.id === id)), l = record(cards, c, c.rows.slice(0, 1), 9), order = new Map(items.map((i) => [i.id, i.order]));
    for (const x of l) if (x.do === 'edit') order.set(x.id, /** @type {any} */ (x.changes).order); return [ids.toSorted((x, y) => Number(order.get(x)) - Number(order.get(y))).join(''), l.filter((x) => x.do === 'create').length];
  };
  assert.deepEqual(after('d', full('a')), ['adbce', 1]); assert.deepEqual(after('b', full('a')), ['abcde', 1]); assert.deepEqual(after('e', []), ['eabcd', 1]);
  assert.deepEqual(after('a', full('c')), ['bcade', 1], 'también hacia abajo'); assert.deepEqual(after('e', [...full('a', 'c'), done('x', 'b', 0)]), ['abced', 1], 'lo que está a medias no cuenta como terminado');
  assert.deepEqual(after('d', [...full('a'), done('x', 'd', 1)]), ['abcde', 1], 'solo se mueve al empezarlo'); assert.deepEqual(after('a', full('a')), ['abcde', 0], 'sin nada que apuntar no se mueve');
});
test('T20-C3 · después de un ejercicio toca el siguiente sin terminar', () => {
  const items = ['a', 'b', 'c'].map((id, i) => item(id, i, '1:1:')), next = (/** @type {string} */ id, /** @type {string[]} */ ...l) => nextOf(cardsOf('s1', items, l.map((i) => done(`${i}0`, i, 0))), id)?.item.id;
  assert.equal(next('a', 'a'), 'b'); assert.equal(next('a', 'a', 'b'), 'c'); assert.equal(next('c', 'c'), 'a', 'si detrás no queda ninguno, el primero'); assert.equal(next('b', 'a', 'b', 'c'), undefined);
});

test('una sesión de un solo ejercicio se guarda entera, terminada y con todo hecho', () => {
  const l = whole({ id: 'ses1', item: 'item1', name: 'Correr en cinta', start: 1000, end: 5000, exercise: 'c-running-treadmill', plan: 't450v10000+t150v12000;t450v10000' });
  assert.deepEqual(l.map((x) => [x.do, x.entity]), [['create', 'session'], ['create', 'item'], ['create', 'set'], ['create', 'set']]); assert.deepEqual(l[0].fields, { name: 'Correr en cinta', start: 1000, end: 5000 });
  assert.deepEqual(l.slice(2).map((x) => x.fields), [{ item: 'item1', slot: 0, at: 1000, legs: 't450v10000+t150v12000' }, { item: 'item1', slot: 1, at: 1001, legs: 't450v10000' }]);
  const [card] = cardsOf('ses1', [{ id: 'item1', ...l[1].fields }], l.slice(2).map((x, i) => ({ id: `set${i}`, ...x.fields }))); assert.equal(card.done, card.rows.length);
});

test('T35-C6 · una ruta grabada es la vuelta que tocaba, y lo previsto de seguido le deja su sitio', () => {
  const r = { id: 'vuelta-1', legs: 'd8020t2590c64', at: 9000 }, I = (/** @type {string} */ id, /** @type {string} */ plan, order = 0) => ({ id, session: 's1', exercise: 'c-running-outdoor', order, plan }), S = (/** @type {string} */ item, /** @type {number} */ slot, /** @type {string} */ legs) => ({ id: `${item}-${slot}`, item, slot, at: 1, weight: null, reps: null, secs: null, legs });
  const made = (/** @type {any[]} */ items, /** @type {any[]} */ sets) => { const cards = cardsOf('s1', items, sets), c = /** @type {any} */ (cards.find((x) => x.item.id === 'a')); return logRoute(cards, c, r); }, lap = (/** @type {number} */ slot) => ({ do: 'create', entity: 'set', id: 'vuelta-1', fields: { item: 'a', slot, at: 9000, legs: r.legs } }), plan = (/** @type {string} */ p) => ({ do: 'edit', id: 'a', changes: { plan: p } });
  assert.deepEqual(made([I('a', '_')], []), [plan(r.legs), lap(0)]); assert.deepEqual(made([I('a', 'd5000')], []), [plan(r.legs), lap(0)]); assert.deepEqual(made([I('a', r.legs)], []), [lap(0)]);
  // Había intervalos previstos: si no se ha hecho ninguno, se cambian por la ruta; si ya hay alguno, es el siguiente.
  assert.deepEqual(made([I('a', 't60+t60;t60+t60')], []), [plan(r.legs), lap(0)]); assert.deepEqual(made([I('a', 'd1000;d1000;d1000')], [S('a', 0, 'd1000')]), [plan(`d1000;${r.legs};d1000`), lap(1)]);
  // Ya estaba hecho: es una vuelta más. Si no caben más, no se toca nada.
  assert.deepEqual(made([I('a', 'd1000')], [S('a', 0, 'd1000')]), [plan(`d1000;${r.legs}`), lap(1)]); assert.equal(made([I('a', Array(30).fill('d1000').join(';'))], Array.from({ length: 30 }, (_, k) => S('a', k, 'd1000'))), null);
  // Se coloca detrás del último terminado, como al apuntar una serie.
  const l = /** @type {any[]} */ (made([I('b', 'd1000', 0), I('a', '_', 1), I('z', 'd1000', 2)], [S('z', 0, 'd1000')])); assert.deepEqual(l.filter((x) => 'changes' in x && 'order' in x.changes).map((x) => [x.id, x.changes.order]), [['z', 1], ['a', 2]]);
});
test('T35-C7 · si el ejercicio de una ruta ya no está, se apunta en uno nuevo', () => {
  assert.deepEqual(newRoute({ session: 's1', item: 'n1', exercise: 'c-bicycling', order: 3 }, { id: 'v1', legs: 'd9000t1800', at: 5 }), [{ do: 'create', entity: 'item', id: 'n1', fields: { session: 's1', exercise: 'c-bicycling', order: 3, plan: 'd9000t1800' } }, { do: 'create', entity: 'set', id: 'v1', fields: { item: 'n1', slot: 0, at: 5, legs: 'd9000t1800' } }]);
});

test('T36-C4 · al corregir la subida de una ruta cambia lo apuntado, salvo que se hubiera cambiado a mano', () => {
  const item = { id: 'a', session: 's1', exercise: 'c-running-outdoor', order: 0, plan: 'd8000t2500c90' }, D = (/** @type {string} */ legs, slot = 0) => ({ id: 'v1', item: 'a', slot, at: 1, weight: null, reps: null, secs: null, legs });
  assert.deepEqual(reclimb(item, D('d8000t2500c90'), 90, 41), [{ do: 'edit', id: 'a', changes: { plan: 'd8000t2500c41' } }, { do: 'edit', id: 'v1', changes: { legs: 'd8000t2500c41' } }]);
  // La distancia se corrigió a mano y la subida no: solo cambia la subida, y lo previsto se queda.
  assert.deepEqual(reclimb(item, D('d8200t2500c90'), 90, 41), [{ do: 'edit', id: 'v1', changes: { legs: 'd8200t2500c41' } }]); assert.deepEqual(reclimb({ ...item, plan: 'd8000t2500c90;d1000' }, D('d1000', 1), 0, 12), [{ do: 'edit', id: 'a', changes: { plan: 'd8000t2500c90;d1000c12' } }, { do: 'edit', id: 'v1', changes: { legs: 'd1000c12' } }]);
  assert.deepEqual(reclimb(item, D('d8000t2500c90'), 90, 0).at(-1), { do: 'edit', id: 'v1', changes: { legs: 'd8000t2500' } }, 'si no se sube nada, no se apunta');
  for (const [legs, was, now] of /** @type {[string, number, number][]} */ ([['d8000t2500c60', 90, 41], ['d8000t2500', 90, 41], ['d8000t2500c90', 90, 90], ['d8000t2500c90', 90.4, 89.6], ['t60+t60', 0, 41]])) assert.deepEqual(reclimb(item, D(legs), was, now), [], legs);
});
