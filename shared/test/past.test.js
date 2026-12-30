import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check } from '../src/goals.js';
import { canReopen, dayOf, endingAt, finished, formOf, hourOf, lengthOf, momentOf, suggested, whenOf } from '../src/past.js';
import { upcoming } from '../src/program.js';
import { doneOf } from '../src/progress.js';
import { begin, IDLE, pastOf, setsOf } from '../src/training.js';
import { seriesBetween, weekStart } from '../src/week.js';
import { spoken } from '../src/when.js';

const at = (/** @type {number} */ y, /** @type {number} */ m, /** @type {number} */ d, h = 0, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s).getTime(), MIN = 60_000, NOW = at(2026, 12, 30, 20);

test('T27-C5 · no admite un momento que no ha llegado, y sin duración no se inventa ninguna', () => {
  const old = { start: at(2026, 12, 29, 19), end: at(2026, 12, 29, 19) }, f = formOf(old), put = (/** @type {Partial<typeof f>} */ x, now = NOW) => whenOf({ ...f, ...x }, old, now);
  assert.deepEqual(f, { day: '2026-12-29', hour: '19:00', length: '' }); assert.deepEqual(put({}), old);
  assert.deepEqual(put({ day: '2026-12-30' }), { start: at(2026, 12, 30, 19), end: at(2026, 12, 30, 19) }); assert.deepEqual(put({ day: '2026-12-30', hour: '20:00' }), { start: NOW, end: NOW }); assert.equal(put({ day: '2026-12-30', hour: '20:01' }), 'Ese momento aún no ha llegado'); assert.equal(put({ day: '2026-12-31' }), 'Ese momento aún no ha llegado');
  assert.deepEqual(put({ day: '2026-12-30', length: '60' }), { start: at(2026, 12, 30, 19), end: NOW }); assert.equal(put({ day: '2026-12-30', length: '61' }), 'Con esa duración terminaría más tarde de ahora');
  for (const x of [{ day: '' }, { hour: '' }, { day: '0202-12-29' }]) assert.equal(put(x), 'Pon el día y la hora'); assert.match(String(put({ length: 'una hora' })), /en minutos/);
  assert.deepEqual(['75', '1:15', ' 90 ', '', '0', '1440', '24:00', '1441', '1:75', '-5', '1,5'].map(lengthOf), [75 * MIN, 75 * MIN, 90 * MIN, 0, 0, 1440 * MIN, 1440 * MIN, null, null, null, null]);
});
test('T27-C5 · los días de cambio de hora dan la hora que se ha escrito', () => {
  // En marzo hay una hora que no existe y en octubre otra que se repite. Vale para cualquier zona: con UTC no cambia nada.
  for (const day of ['2026-03-29', '2026-10-25', '2026-02-28', '2024-02-29']) for (const hour of ['00:00', '12:30', '23:59']) { const t = /** @type {number} */ (momentOf(day, hour)); assert.deepEqual([dayOf(t), hourOf(t)], [day, hour]); }
  assert.deepEqual(suggested([], at(2026, 3, 30, 9)), { start: at(2026, 3, 29, 18), end: at(2026, 3, 29, 18) });
});
test('T27-C7 · corregir cuándo fue conserva lo que no se toca, hasta el segundo', () => {
  const old = { start: at(2026, 12, 27, 18, 3, 27), end: at(2026, 12, 27, 19, 10, 5) }, f = formOf(old); assert.deepEqual(f, { day: '2026-12-27', hour: '18:03', length: '66' }); assert.deepEqual(whenOf(f, old, NOW), old);
  assert.deepEqual(whenOf({ ...f, day: '2026-12-26' }, old, NOW), { start: at(2026, 12, 26, 18, 3), end: at(2026, 12, 26, 18, 3) + (old.end - old.start) }); assert.deepEqual(whenOf({ ...f, length: '50' }, old, NOW), { start: old.start, end: old.start + 50 * MIN }); assert.deepEqual(whenOf({ ...f, length: '' }, old, NOW), { start: old.start, end: old.start });
  const s = (/** @type {number | null} */ end) => ({ id: 's', name: 'x', start: 0, end }); assert.ok(canReopen(s(NOW - IDLE), NOW)); assert.ok(!canReopen(s(NOW - IDLE - 1), NOW)); assert.ok(!canReopen(s(null), NOW));
});
test('lo que viene puesto es ayer, hacia la hora de la última sesión', () => {
  const s = (/** @type {string} */ id, /** @type {number} */ start) => ({ id, name: id, start, end: start + 1 }), l = [s('a', at(2026, 12, 20, 7, 50)), s('b', at(2026, 12, 28, 18, 44)), s('c', at(2026, 12, 24, 10))];
  assert.equal(suggested(l, NOW).start, at(2026, 12, 29, 18, 30)); assert.deepEqual(finished([...l, { id: 'z', name: 'z', start: NOW }]).map((x) => x.id), ['b', 'c', 'a']); assert.equal(suggested([], at(2027, 1, 1, 9)).start, at(2026, 12, 31, 18));
});

/** Cuatro semanas de sesiones, con la hora en que se apuntó cada serie. @param {(start: number, k: number) => number} noted */
function log(noted) {
  const T = ['empuje', 'tiron', 'pierna'], X = ['c-a', 'c-b', 'c-c'], sessions = [], items = [], sets = [];
  for (let k = 0; k < 10; k++) { const start = at(2026, 12, 1 + 3 * k, 18), id = `s${k}`; sessions.push({ id, name: T[k % 3], start, end: start + 60 * MIN, template: T[k % 3] }); for (const [j, x] of X.entries()) { items.push({ id: `${id}${x}`, session: id, exercise: x, order: j, plan: '1000:5:;1000:5:' }); for (const slot of [0, 1]) sets.push({ id: `${id}${x}${slot}`, item: `${id}${x}`, slot, at: noted(start, k) + slot, weight: 40_000 + 1000 * k, reps: 8, secs: null }); } }
  return { sessions, items, sets };
}
/** @param {ReturnType<typeof log>} l */
function read({ sessions, items, sets }) {
  const by = setsOf(sets), all = { sessions, items, by, exercise: () => ({ name: 'x', muscles: ['chest'], secondary: ['triceps'], measure: /** @type {const} */ ('weight') }) }, goal = { id: 'g', from: at(2026, 12, 1) }, order = (/** @type {number} */ a) => ({ order: a, name: '' });
  return {
    goals: [check({ ...goal, type: 'mark', exercise: 'c-a', weight: 45_000, reps: 8 }, all, NOW), check({ ...goal, type: 'sessions', count: 2 }, all, NOW), check({ ...goal, type: 'muscle', muscle: 'chest', count: 6 }, all, NOW)].map(({ best, ...g }) => ({ ...g, hits: g.hits.map((h) => [h.session, dayOf(h.at)]), best: best?.id })),
    week: [...seriesBetween(sessions, items, sets, weekStart(NOW), weekStart(NOW, 1))].sort(), done: doneOf(sessions, items, by), past: pastOf('c-b', sessions, items, by).map((p) => [p.session.id, p.plan]), next: upcoming(['empuje', 'tiron', 'pierna'].map((id, i) => ({ id, ...order(i) })), sessions, 2).map((t) => t.id),
  };
}
test('T27-C1 · apuntar una sesión después da lo mismo que apuntarla en su momento: progreso, metas, semana, músculos y vuelta del grupo', () => {
  const then = log((start) => start), later = log((start, k) => (k % 3 === 1 ? NOW - k * MIN : start)), expected = read(then);
  assert.equal(expected.goals[0].hits.length, 1); assert.ok(expected.goals[1].hits.length > 2); assert.ok(expected.week.length); assert.deepEqual(read(later), expected);
  // Tampoco importa en qué orden llegaron.
  for (let k = 1; k < 10; k++) { const turn = (/** @type {any[]} */ l) => [...l.slice(k), ...l.slice(0, k)]; assert.deepEqual(read({ sessions: turn(later.sessions), items: turn(later.items), sets: turn(later.sets) }), expected); }
});
test('T27-C3 · lo de la última vez es lo anterior a ese día, no lo que se hizo después', () => {
  const { sessions, items, sets } = log((s) => s), by = setsOf(sets), last = (/** @type {number} */ before, skip = '') => pastOf('c-a', sessions, items, by, skip, before)[0]?.session.id;
  assert.equal(last(Infinity), 's9'); assert.equal(last(at(2026, 12, 14)), 's4'); assert.equal(last(sessions[4].start), 's3', 'la del mismo momento no es anterior'); assert.equal(last(at(2026, 11, 1)), undefined); assert.equal(last(sessions[4].start + 1, 's4'), 's3', 'ni ella misma');
});
test('una sesión que ya pasó se guarda terminada, también sin saber cuánto duró', () => {
  const [c] = begin({ id: 'a', name: 'x', start: 5, end: 5, template: 't' }, []); assert.deepEqual(c, { do: 'create', entity: 'session', id: 'a', fields: { name: 'x', start: 5, end: 5, template: 't' } }); assert.deepEqual(begin({ id: 'a', name: 'x', start: 5 }, [])[0], { do: 'create', entity: 'session', id: 'a', fields: { name: 'x', start: 5 } });
});
test('cuándo fue se dice con sus horas o, si no se sabe cuánto duró, solo con la de empezar', () => { const s = at(2026, 6, 16, 19); assert.equal(spoken(s, s + 65 * MIN), 'Martes, 16 de junio, de 19:00 a 20:05'); assert.equal(spoken(s, s), 'Martes, 16 de junio, a las 19:00'); });

test('un cardio apuntado sin decir cuándo acaba de terminar, y su duración es la suya', () => {
  const now = new Date(2026, 5, 17, 20).getTime(), H = 3_600_000, known = { secs: 1800, noSecs: 0 };
  assert.deepEqual(endingAt(null, known, now), { start: now - H / 2, end: now }); assert.deepEqual(endingAt(null, { secs: 0, noSecs: 1 }, now), { start: now, end: now });
  // Si falta el tiempo de una parte, no se sabe el de todo.
  assert.deepEqual(endingAt(null, { secs: 600, noSecs: 1 }, now), { start: now, end: now });
  // Con día y hora empieza ahí. Lo que se haya escrito como duración manda, y nunca termina más tarde de ahora.
  const start = now - 24 * H; assert.deepEqual(endingAt({ start, end: start }, known, now), { start, end: start + H / 2 }); assert.deepEqual(endingAt({ start, end: start + H }, known, now), { start, end: start + H });
  assert.deepEqual(endingAt({ start: now - 60_000, end: now - 60_000 }, known, now), { start: now - 60_000, end: now });
});
