import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { coverage } from '../src/coverage.js';
import { CATALOG } from '../src/exercises.js';
import { lately, observe, planned, sideOf, stalled } from '../src/quality.js';

const H = 3_600_000, at = (/** @type {number} */ day, h = 18) => new Date(2026, 5, 1 + day, h).getTime(); // el día 0 es lunes 1 de junio
/** @type {Record<string, { name: string, muscles: string[], secondary: string[] }>} */
const X = { banca: { name: 'Press de banca', muscles: ['chest'], secondary: ['shoulders', 'triceps'] }, remo: { name: 'Remo en polea', muscles: ['middle-back'], secondary: ['biceps', 'lats'] }, curl: { name: 'Curl', muscles: ['biceps'], secondary: ['forearms'] }, sentadilla: { name: 'Sentadilla', muscles: ['quadriceps'], secondary: ['glutes', 'hamstrings'] }, gemelo: { name: 'Gemelo', muscles: ['calves'], secondary: [] } };
const exercise = (/** @type {string} */ id) => X[id] ?? null;
/** Sesiones hechas: día y series de cada ejercicio. @param {[number, Record<string, number>][]} list */
function log(...list) {
  const sessions = list.map(([d], i) => ({ id: `s${i}`, name: '', start: at(d), end: at(d) + H })), items = list.flatMap(([, l], i) => Object.keys(l).map((x, k) => ({ id: `s${i}-${k}`, session: `s${i}`, exercise: x, order: k, plan: '::' })));
  return { sessions, items, sets: list.flatMap(([d, l], i) => Object.values(l).flatMap((n, k) => Array.from({ length: n }, (_, slot) => ({ id: `s${i}-${k}-${slot}`, item: `s${i}-${k}`, slot, at: at(d) + slot, weight: 60_000, reps: 10, secs: null })))), exercise };
}
const weeks = (/** @type {number} */ n, /** @type {[number, Record<string, number>][]} */ ...days) => Array.from({ length: n }, (_, k) => days.map(([d, l]) => /** @type {[number, Record<string, number>]} */ ([d + 7 * k, l]))).flat();
const look = (/** @type {ReturnType<typeof log>} */ l, /** @type {number} */ now) => { const r = lately({ ...l, now }); assert.ok(r.ready, 'hay datos'); return r; };
const of = (/** @type {{ muscles: { m: string, series: number, days: number }[] }} */ w, /** @type {string} */ m) => { const x = w.muscles.find((y) => y.m === m); return x ? [x.series, x.days] : null; };
/** Las observaciones en una línea: qué son y de qué músculos. */
const said = (/** @type {any} */ w, target = 10, watch = ['chest', 'middle-back', 'quadriceps', 'calves']) => observe(w, { target, watch }).map((n) => (n.id === 'balance' ? `${n.id}:${n.more}` : `${n.id}:${n.muscles.map((x) => x.m).join()}`)).join(' ');

test('T18-C1 · cada observación sale cuando debe y no cuando no debe', () => {
  const good = { banca: 5, remo: 5, sentadilla: 5, gemelo: 5 }, all = look(log(...weeks(4, [0, good], [3, good])), at(28, 9));
  assert.equal(said(all), '', 'con todo en su sitio no dice nada'); assert.deepEqual([all.weeks, all.idle, of(all, 'chest'), of(all, 'triceps'), all.push, all.pull], [4, 0, [10, 2], [5, 2], 10, 10]);
  // Un músculo que no se toca, y otro que se queda corto. El que no se vigila no sale.
  const { gemelo: _, ...three } = good, short = look(log(...weeks(4, [0, three], [3, { ...three, sentadilla: 2 }])), at(28, 9)); assert.equal(said(short), 'none:calves low:quadriceps'); assert.equal(said(short, 10, ['chest']), ''); assert.equal(said(short, 7), 'none:calves'); assert.equal(said(short, 11), 'none:calves low:quadriceps,chest,middle-back', 'los más cortos, primero');
  assert.equal(said(short, 10, []), '');
  // Empujar y tirar: con un poco más de un lado no dice nada.
  const both = (/** @type {number} */ a, /** @type {number} */ b) => said(look(log(...weeks(4, [0, { banca: a, remo: b }], [3, { banca: a, remo: b }])), at(28, 9)), 1, []);
  assert.deepEqual([both(6, 4), both(4, 6), both(5, 4), both(2, 1), both(4, 0)], ['balance:push', 'balance:pull', '', '', 'balance:push']);
  // Todas las series el mismo día.
  assert.equal(said(look(log(...weeks(4, [0, { banca: 12, remo: 12 }], [3, { remo: 1 }])), at(28, 9)), 10, ['chest', 'middle-back']), 'oneday:chest'); assert.equal(said(look(log(...weeks(4, [0, { banca: 8, remo: 8 }])), at(28, 9)), 10, ['chest']), 'low:chest', 'si además son pocas, solo dice que son pocas');
});
test('T18-C1 · un ejercicio está estancado si no mejora en nada en tres semanas y tres sesiones', () => {
  /** @param {[number, [number | null, number | null, number?][]][]} days @param {any} [measure] */
  const x = (days, measure = 'weight') => ({ id: 'x', measure, past: days.map(([d, rows], i) => /** @type {any} */ ({ session: { id: `s${i}`, start: at(d) }, item: {}, plan: '', rows: rows.map(([w, reps, secs = null], slot) => ({ slot, weight: w && w * 1000, reps, secs })) })).reverse() }), is = (/** @type {ReturnType<typeof x>} */ l, now = at(28)) => stalled([l], now).map((r) => [Math.round((r.since - at(0)) / 86_400_000), r.times, r.best.value]);
  assert.deepEqual(is(x([[0, [[60, 10]]], [7, [[60, 10]]], [14, [[60, 9]]], [21, [[60, 10]]]])), [[0, 3, 60_000]]);
  assert.deepEqual([is(x([[0, [[60, 10]]], [10, [[60, 10]]], [21, [[60, 10]]]])), is(x([[0, [[60, 10]]], [7, [[60, 10]]], [14, [[60, 10]]], [20, [[60, 10]]]]))], [[], []], 'con dos sesiones o con menos de tres semanas es pronto');
  // Más peso, más repeticiones u otra serie ya es mejorar.
  for (const rows of /** @type {[number, number][][]} */ ([[[62.5, 6]], [[60, 11]], [[60, 10], [60, 6]]])) assert.deepEqual(is(x([[0, [[60, 10]]], [7, [[60, 10]]], [14, rows], [21, [[60, 10]]]])), [], JSON.stringify(rows));
  assert.deepEqual(is(x([[0, [[60, 10]]], [7, [[60, 10]]], [14, [[60, 10]]], [21, [[60, 10]]]]), at(60)), [], 'si ya no se hace, no está estancado');
  assert.deepEqual(is(x([[0, [[null, 12]]], [7, [[null, 12]]], [14, [[null, 10]]], [21, [[null, 12]]]], 'reps')), [[0, 3, 12]]); assert.deepEqual(is(x([[0, [[null, 12]]], [7, [[5, 8]]], [14, [[7.5, 8]]], [21, [[10, 8]]]], 'reps')), [], 'con más peso añadido mejora'); assert.deepEqual(is(x([[0, [[null, null, 60]]], [7, [[null, null, 50]]], [14, [[null, null, 60]]], [21, [[null, null, 60]]]], 'time')), [[0, 3, 60]]); assert.deepEqual(is(x([])), []);
});
test('T18-C2 · con menos de dos semanas de datos lo dice, en lugar de sacar conclusiones', () => {
  const l = log([0, { banca: 3 }], [2, { banca: 3 }], [7, { banca: 3 }], [9, { banca: 3 }]), see = (/** @type {number} */ now, /** @type {any} */ from = l) => { const r = lately({ ...from, now }); return r.ready ? r.weeks : { left: r.left }; };
  assert.deepEqual(see(at(0), log()), { left: 14 }); assert.deepEqual([see(at(0, 20), log([0, { banca: 3 }])), see(at(9, 20)), see(at(13))], [{ left: 13 }, { left: 4 }, { left: 1 }]); assert.equal(see(at(14, 0)), 2, 'el día 14 ya hay dos semanas');
  assert.equal(see(at(13, 20), log([0, { banca: 3 }], [13, { banca: 3 }])), 2, 'si hoy ya se ha entrenado, hoy cuenta'); assert.deepEqual(see(at(40), log([0, { banca: 3 }], [38, { banca: 3 }])), { left: 0 }, 'una sola semana de las cuatro últimas');
  // Lo que se quedó en marcha o sin nada apuntado no son datos.
  const open = log([0, { banca: 3 }], [14, { banca: 3 }]); open.sessions[0].end = /** @type {any} */ (null); assert.deepEqual(see(at(15), open), { left: 13 }); assert.deepEqual(see(at(15), log([0, {}], [14, { banca: 3 }])), { left: 13 });
  // Una semana de vacaciones no baja la media, y lo anterior a cuatro semanas no cuenta.
  const holiday = look(log([0, { banca: 9 }], [7, { banca: 4 }], [14, { banca: 4 }], [28, { banca: 4 }]), at(35, 9)); assert.deepEqual([holiday.weeks, holiday.idle, of(holiday, 'chest'), holiday.from, holiday.to], [3, 1, [4, 1], at(7, 0), at(35, 0)]);
});
test('T18-C3 · usa la misma cuenta de series que el mapa muscular', () => {
  const week = /** @type {[number, Record<string, number>][]} */ ([[0, { banca: 4, curl: 3 }], [2, { sentadilla: 5, gemelo: 2 }], [4, { remo: 3, banca: 2 }]]), l = log(...weeks(2, ...week)), map = coverage({ id: '', planned: () => [], templates: [], perWeek: 0, ...l, now: at(13, 23) }).filter((x) => x.done);
  const mine = look(l, at(14, 0)); assert.deepEqual(Object.fromEntries(mine.muscles.map((x) => [x.m, x.series])), Object.fromEntries(map.map((x) => [x.m, x.done]))); assert.ok(map.some((x) => x.done % 1), 'hay medias series');
  // Solo un fichero suma medias series: si alguien escribe otra cuenta, esto falla.
  const root = new URL('../../', import.meta.url), files = ['shared/src', 'shared/client', 'frontend/src'].flatMap((d) => readdirSync(new URL(d, root), { recursive: true }).map((f) => `${d}/${f}`)).filter((f) => /\.(js|ts)$/.test(f)); assert.ok(files.length > 40);
  assert.deepEqual(files.filter((f) => readFileSync(new URL(f, root), 'utf8').split('\n').some((x) => /secondary/.test(x) && /\/ 2\b|\b0?\.5\b/.test(x))), ['shared/src/week.js']);
});
test('la semana de un grupo sale de sus sesiones y de cuántas se hacen', () => {
  const day = (/** @type {Record<string, number>} */ l) => Object.entries(l).map(([x, n]) => /** @type {[any, number]} */ ([exercise(x), n])), push = day({ banca: 6 }), pull = day({ remo: 6 }), at3 = /** @type {any} */ (planned([push, pull, []], 3)); assert.equal(planned([[]], 3), null);
  assert.deepEqual([of(at3, 'chest'), of(at3, 'middle-back'), at3.push, at3.pull], [[9, 1.5], [9, 1.5], 9, 9], 'dos sesiones, tres veces por semana'); assert.equal(said(planned([push, pull], 2), 5, ['chest', 'calves']), 'none:calves oneday:chest');
});
test('qué es empujar y qué es tirar', () => {
  const by = (/** @type {string} */ name) => { const x = CATALOG.find((e) => e.name === name); assert.ok(x, name); return sideOf(x); };
  for (const n of ['Press de banca con barra', 'Contractora de pecho', 'Elevación frontal con una mancuerna a dos manos']) assert.equal(by(n), 'push', n); for (const n of ['Pájaros con mancuernas', 'Pájaros en máquina', 'Rotación externa con goma']) assert.equal(by(n), 'pull', n);
  assert.equal(sideOf(X.sentadilla), null); assert.equal(sideOf(X.remo), 'pull');
});
