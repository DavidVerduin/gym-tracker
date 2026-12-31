import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BRIEF, brief, shape } from '../src/brief.js';
import { bestTime, cardioBests, MARKS, nearRun, nextRun } from '../src/cardio-progress.js';
import { check, goalText } from '../src/goals.js';
import { fastest, summary } from '../src/route.js';

/** @typedef {import('../src/route.js').Spot} Spot */
/** Una ruta inventada. @param {[number, number][]} parts metros y segundos de cada parte @param {number} [step] metros entre puntos @returns {import('../src/route.js').Route} */
function made(parts, step = 10) {
  let t = 0, d = 0; /** @type {Spot[]} */ const spots = []; const put = () => spots.push({ t, lat: 40 + d / 111_195, lon: -3.5, d, alt: 600, via: spots.length ? '' : 'cut' }); put();
  for (const [m, s] of parts) { if (!m) { t += s; put(); continue; } const n = Math.max(1, Math.round(m / step)), d0 = d, t0 = t; for (let i = 1; i <= n; i++) { d = d0 + (m * i) / n; t = t0 + (s * i) / n; put(); } }
  return { source: 'baro', secs: t, spots };
}
/** El mejor tramo probando a empezar en cada metro: lento y sin atajos. @param {import('../src/route.js').Route} r @param {number} dist */
function brute({ spots }, dist) {
  const end = spots[spots.length - 1].d, first = (/** @type {number} */ d) => { const j = spots.findIndex((s) => s.d >= d), q = spots[j], p = spots[j - 1]; return !p || q.d === d ? q.t : p.t + ((q.t - p.t) * (d - p.d)) / (q.d - p.d); }, last = (/** @type {number} */ d) => { let i = spots.length - 1; while (spots[i].d > d) i--; const p = spots[i], q = spots[i + 1]; return !q || p.d === d ? p.t : p.t + ((q.t - p.t) * (d - p.d)) / (q.d - p.d); };
  let best = Infinity; for (let d = 0; d + dist <= end; d++) best = Math.min(best, first(d + dist) - last(d)); return best;
}
const SEED = (/** @type {number} */ k) => () => (k = (k * 48271) % 2147483647) / 2147483647;

test('T38-C1 · el mejor tiempo es el tramo más rápido, esté donde esté', () => {
  // Ocho kilómetros con cinco seguidos más rápidos, empezando en cada sitio posible.
  for (let from = 0; from <= 3000; from += 250) { const r = made([[from, from * 0.36], [5000, 1450], [3000 - from, (3000 - from) * 0.36]].filter(([m]) => m).map(([m, s]) => /** @type {[number, number]} */ ([m, s]))); assert.equal(fastest(r, 5000), 1450, `desde ${from} m`); assert.equal(fastest(r, 8000), Math.round(1450 + 1080)); assert.equal(fastest(r, 8001), null); }
  // Pararse a mitad cuenta si el tramo pasa por ahí, y no si lo esquiva.
  const stop = made([[2000, 600], [0, 120], [3000, 870]]); assert.equal(fastest(stop, 3000), 870); assert.equal(fastest(stop, 5000), 1590); assert.equal(fastest(made([[1000, 300], [0, 60], [1000, 300]]), 1500), 510);
  assert.equal(fastest({ spots: [] }, 1000), null); assert.equal(fastest(made([[1000, 300]]), 0), null);
});
test('T38-C1 · coincide con el cálculo a fuerza bruta en rutas al azar', () => {
  const rnd = SEED(11); for (let k = 0; k < 40; k++) {
    const r = made(Array.from({ length: 3 + Math.floor(rnd() * 12) }, () => /** @type {[number, number]} */ (rnd() < 0.15 ? [0, Math.ceil(rnd() * 90)] : [20 + Math.floor(rnd() * 600), 10 + Math.floor(rnd() * 200)])), 5 + Math.floor(rnd() * 60)), end = r.spots[r.spots.length - 1].d;
    for (const dist of [50, 400, 1000, Math.floor(end)]) { const mine = fastest(r, dist); if (dist > end) { assert.equal(mine, null); continue; } const slow = brute(r, dist); assert.ok(mine !== null && mine <= slow + 0.5001 && mine >= slow - 2, `${dist} m: ${mine} y ${slow}`); }
  }
});
test('T38-C4 · el resumen de una ruta trae sus tiempos y un dibujo pequeño que cabe en su cuadro', () => {
  const r = made([[5200, 1600]]), b = brief(r); assert.deepEqual({ ...b, shape: '' }, { v: BRIEF, dist: 5200, secs: 1600, fast: { 1000: 308, 3000: 923, 5000: 1538 }, shape: '' }); assert.deepEqual(summary(r).dist, b.dist); assert.ok(MARKS.includes(42_195));
  const spots = Array.from({ length: 6000 }, (_, i) => /** @type {Spot} */ ({ t: i, lat: 40 + Math.sin(i / 900) / 50, lon: -3 + Math.cos(i / 700) / 40, d: i, alt: 0, via: i === 3000 || !i ? 'cut' : '' })), d = shape(spots); assert.ok(d.length < 1200, `${d.length}`); assert.equal(d.match(/M/g)?.length, 2, 'una pausa corta el trazo');
  const n = d.match(/-?[\d.]+/g)?.map(Number) ?? []; assert.ok(n.every((v) => v >= 7.9 && v <= 92.1)); assert.ok(Math.max(...n) - Math.min(...n) > 80, 'lo llena'); assert.equal(shape([]), ''); assert.match(shape([spots[0]]), /^M50 50$/);
});

const DAY = 86_400_000, MON = new Date(2026, 2, 2, 18).getTime();
/** Tres salidas: 8 km con cinco rápidos en medio, 5 km a mano y 6 km con ruta. */
const LONG = made([[2000, 720], [5000, 1450], [1000, 360]]), SIX = made([[6000, 1920]]);
const track = (/** @type {import('../src/route.js').Route} */ r) => ({ dist: summary(r).dist, secs: summary(r).secs, best: (/** @type {number} */ d) => fastest(r, d) }), TRACKS = /** @type {Record<string, ReturnType<typeof track>>} */ ({ a: track(LONG), c: track(SIX) }), tracks = (/** @type {string} */ id) => TRACKS[id] ?? null;
const row = (/** @type {string} */ id, /** @type {string} */ legs) => ({ id, legs, slot: 0, at: MON, weight: null, reps: null, secs: null }), days = [{ id: 's1', at: MON, rows: [row('a', 'd8000t2530')] }, { id: 's2', at: MON + DAY, rows: [row('b', 'd5000t1500')] }, { id: 's3', at: MON + 2 * DAY, rows: [row('c', 'd6000t1920')] }];

test('T38-C2 · lo apuntado a mano sigue contando a ritmo medio, con rutas y sin ellas', () => {
  assert.deepEqual(bestTime(days, 5000), { id: 's2', at: MON + DAY, value: 1500, dist: 5000 }, 'sin rutas, como antes'); assert.deepEqual(bestTime(days, 5000, tracks), { id: 's1', at: MON, value: 1450, dist: 8000, part: true });
  assert.deepEqual(bestTime(days.slice(1), 5000, tracks), { id: 's2', at: MON + DAY, value: 1500, dist: 5000 }, 'lo escrito a mano gana si es mejor'); assert.deepEqual(bestTime(days.slice(2), 5000, tracks), { id: 's3', at: MON + 2 * DAY, value: 1600, dist: 6000 }, 'a ritmo parejo, el tramo y la media son lo mismo');
  assert.deepEqual(cardioBests(days, 'outdoor', 'steady', tracks).filter((b) => /^t/.test(b.id)).map((b) => [b.name, b.value, b.note]), [['1 km', '4:50', 'el mejor tramo de 8 km'], ['3 km', '14:30', 'el mejor tramo de 8 km'], ['5 km', '24:10', 'el mejor tramo de 8 km']]);
  assert.deepEqual(cardioBests(days, 'outdoor', 'steady').filter((b) => /^t/.test(b.id)).map((b) => b.note), ['a ritmo medio en 5 km', 'a ritmo medio en 5 km', '']); assert.deepEqual(nextRun(days, 'outdoor', tracks), { dist: 5000, secs: 1440 }); assert.deepEqual(nextRun(days, 'outdoor'), { dist: 5000, secs: 1470 });
});
test('T38-C5 · si se corrige a mano, manda lo escrito; sin la ruta, vuelve el ritmo medio', () => {
  for (const legs of ['d7800t2530', 'd8000t2500', 'd8000']) assert.equal(bestTime([{ ...days[0], rows: [row('a', legs)] }], 5000, tracks)?.part, undefined, legs); assert.ok(bestTime([{ ...days[0], rows: [row('a', 'd8000t2530c90')] }], 5000, tracks)?.part, 'corregir solo la subida no cambia los tiempos');
  assert.equal(bestTime(days.slice(0, 1), 5000, () => null)?.value, 1581);
});
test('T38-C3 · una meta se cumple con un tramo de una salida más larga', () => {
  const g = { dist: 5000, secs: 1500 }; assert.equal(nearRun(g, 'd8000t2530', TRACKS['a']), 1); assert.ok(nearRun(g, 'd8000t2530') < 1); assert.equal(nearRun({ dist: 5000, secs: 1440 }, 'd8000t2530', TRACKS['a']), 1440 / 1450); assert.equal(nearRun({ dist: 8000, secs: 2530 }, 'd8000t2530', TRACKS['a']), 1);
  assert.equal(nearRun({ dist: 10_000, secs: 3000 }, 'd8000t2530', TRACKS['a']), nearRun({ dist: 10_000, secs: 3000 }, 'd8000t2530'), 'más larga que la ruta: cuenta lo que faltó'); assert.equal(nearRun({ dist: 10_000 }, 'd8000t2530', TRACKS['a']), 0.8);
  const goal = /** @type {import('../src/goals.js').Goal} */ ({ id: 'g', type: 'mark', exercise: 'x', ...g, from: MON }), exercise = () => ({ name: 'Correr fuera', muscles: [], secondary: [], measure: /** @type {const} */ ('outdoor') }), sessions = [{ id: 's1', name: 'Tarde', start: MON, end: MON + 2_530_000 }], items = [{ id: 'i1', session: 's1', exercise: 'x', order: 0, plan: 'd8000t2530' }], by = new Map([['i1', [{ ...row('a', 'd8000t2530'), item: 'i1' }]]]), log = { sessions, items, by, exercise };
  assert.equal(check(goal, log, MON + DAY).state, 'open'); const met = check(goal, { ...log, tracks }, MON + DAY); assert.deepEqual([met.state, met.ratio, met.hits.map((h) => h.session)], ['met', 1, ['s1']]); assert.equal(goalText(goal, exercise), 'Correr fuera: 5 km en 25:00');
});
