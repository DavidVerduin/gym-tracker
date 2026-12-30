import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestTime, cardioBests, cardioMetrics, cardioText, cardioWeek, formOf, nextRun, strong } from '../src/cardio-progress.js';
import { check, goalText } from '../src/goals.js';
import { daysOf, pointsOf } from '../src/progress.js';
import { pastOf, setsOf } from '../src/training.js';

const H = 3_600_000, DAY = 24 * H, MON = new Date(2026, 5, 15, 18).getTime(), LAP = 't450v10000+t150v12000', FOUR = Array(4).fill(LAP).join(';');
const X = { cinta: 'treadmill', calle: 'outdoor', bici: 'cycling', estatica: 'bike', eliptica: 'elliptical', remo: 'rowing', piscina: 'swimming', comba: 'other', banca: 'weight' };
const exercise = (/** @type {string} */ id) => (id in X ? { name: id, muscles: ['quadriceps'], secondary: [], measure: /** @type {any} */ (X)[id] } : null);
/** Sesiones hechas: [días desde el lunes, ejercicio, vueltas previstas, cuántas se hicieron (todas si no se dice)]. */
function did(/** @type {[number, string, string, number?][]} */ ...list) {
  const sessions = list.map(([d], i) => ({ id: `s${i}`, name: '', start: MON + d * DAY, end: MON + d * DAY + H })), items = list.map(([, x, plan], i) => ({ id: `i${i}`, session: `s${i}`, exercise: x, order: 0, plan }));
  const sets = list.flatMap(([d, x, plan, n = 99], i) => plan.split(';').slice(0, n).map((legs, slot) => ({ id: `i${i}-${slot}`, item: `i${i}`, slot, at: MON + d * DAY + slot, weight: x === 'banca' ? 60_000 : null, reps: x === 'banca' ? 10 : null, secs: null, ...(x === 'banca' ? {} : { legs }) }))); return { sessions, items, by: setsOf(sets), exercise };
}
const days = (/** @type {ReturnType<typeof did>} */ l, /** @type {string} */ x, /** @type {'steady' | 'laps'} */ form) => daysOf(pastOf(x, l.sessions, l.items, l.by).filter((p) => formOf(p) === form));
/** Lo que saldría en cada gráfica. */
const seen = (/** @type {ReturnType<typeof did>} */ l, /** @type {string} */ x, /** @type {'steady' | 'laps'} */ form) => { const d = days(l, x, form); return Object.fromEntries(cardioMetrics(/** @type {any} */ (X)[x], form, d).map((m) => [m.id, pointsOf(d, m).map((p) => p.value)])); };
const bests = (/** @type {ReturnType<typeof did>} */ l, /** @type {string} */ x, /** @type {'steady' | 'laps'} */ form) => cardioBests(days(l, x, form), /** @type {any} */ (X)[x], form).map((b) => [b.name, b.value, b.note].filter(Boolean).join(' | '));
const rows = (/** @type {string} */ plan) => plan.split(';').map((legs) => ({ legs }));

test('T31-C1 · lo de seguido y lo hecho por intervalos nunca se mezclan', () => {
  const l = did([0, 'cinta', 'd5000t1800'], [1, 'cinta', FOUR], [2, 'cinta', 'd6000t2400'], [3, 'cinta', FOUR, 1], [4, 'cinta', 'd400t90;d400t90', 1], [5, 'cinta', LAP]);
  assert.deepEqual(days(l, 'cinta', 'steady').map((d) => d.id), ['s0', 's2']); assert.deepEqual(days(l, 'cinta', 'laps').map((d) => d.id), ['s1', 's3', 's4', 's5'], 'aunque solo se hiciera una vuelta de las previstas');
  assert.deepEqual(seen(l, 'cinta', 'steady'), { speed: [10_000, 9000], dist: [5000, 6000], secs: [1800, 2400] }); assert.deepEqual(seen(l, 'cinta', 'laps'), { speed: [12_000, 12_000, 16_000, 12_000], hard: [600, 150, 90, 150], dist: [7000, 1750, 400, 1750], secs: [2400, 600, 90, 600] });
  // Las dos el mismo día: cada una en lo suyo.
  const both = did([0, 'cinta', 'd1000t360'], [0, 'cinta', FOUR]); both.items[1].session = 's0'; assert.deepEqual([seen(both, 'cinta', 'steady')['dist'], seen(both, 'cinta', 'laps')['dist']], [[1000], [7000]]);
});
test('T31-C2 · velocidad media, distancia, velocidad del tramo fuerte y tiempo a ese ritmo salen exactos', () => {
  // A mano: 5 km en 27:30 son 10,909 km/h. Dos veces el mismo día, 1 km en 6:00 y 2 km en 10:00: 3 km en 16:00, 11,25 km/h.
  assert.deepEqual(seen(did([0, 'cinta', 'd5000t1650']), 'cinta', 'steady'), { speed: [10_909], dist: [5000], secs: [1650] }); const twice = did([0, 'cinta', 'd1000t360'], [0, 'cinta', 'd2000t600']); twice.items[1].session = 's0'; assert.deepEqual(seen(twice, 'cinta', 'steady'), { speed: [11_250], dist: [3000], secs: [960] });
  // El fuerte es el más rápido de cada vuelta. Si cambia de una a otra, la velocidad es la de todos juntos: 3:00 a 12 y 2:00 a 14,5 son 600 + 483,3 m en 5:00, 13 km/h.
  assert.deepEqual(seen(did([0, 'cinta', 't450v10000+t180v12000;t450v10000+t120v14500']), 'cinta', 'laps')['speed'], [13_000]); assert.deepEqual(seen(did([0, 'cinta', 't450v10000+t180v12000;t450v10000+t120v14500']), 'cinta', 'laps')['hard'], [300]);
  assert.deepEqual(strong(rows('t60v12000+t60v8000+t120v12000'), 'treadmill').map((l) => l.secs), [60, 120], 'si empatan, todos'); assert.deepEqual(strong(rows('d750t180+t60v15000+t60v9000'), 'treadmill').length, 2, 'también si una velocidad es calculada'); assert.deepEqual(strong(rows('d400t90+t60'), 'treadmill').map((l) => l.dist), [400], 'el descanso va sin velocidad'); assert.deepEqual(strong(rows('t60+t30'), 'treadmill'), []);
  // Sin velocidad, el de más nivel. En la elíptica no se apunta, así que manda siempre el nivel.
  assert.deepEqual(seen(did([0, 'eliptica', 't120l5+t60l9;t120l5+t60l8']), 'eliptica', 'laps'), { level: [9], hard: [120], secs: [360] }); assert.deepEqual(seen(did([0, 'remo', 't120l3+t60l7;t120l3+t60l7']), 'remo', 'laps'), { level: [7], hard: [120], secs: [360] });
  // Lo que falta no se inventa, y no sale una gráfica de lo que nunca se ha apuntado.
  assert.deepEqual(seen(did([0, 'cinta', 'd5000']), 'cinta', 'steady'), { dist: [5000] }); assert.deepEqual(seen(did([0, 'cinta', 'd5000'], [1, 'cinta', 'd3000t1200']), 'cinta', 'steady'), { speed: [9000], dist: [5000, 3000], secs: [1200] }); assert.deepEqual(seen(did([0, 'comba', '_']), 'comba', 'steady'), { secs: [] });
});
test('T31-C3 · el mejor tiempo en una distancia sale solo de salidas igual de largas o más, y dice que es a ritmo medio', () => {
  const l = did([0, 'calle', 'd4999t1000'], [1, 'calle', 'd5000t1500'], [2, 'calle', 'd6000t1770'], [3, 'calle', 'd10000'], [4, 'calle', 'd5000t1500']), d = days(l, 'calle', 'steady');
  assert.deepEqual(bestTime(d, 5000), { id: 's2', at: MON + 2 * DAY, value: 1475, dist: 6000 }, '4.999 m más deprisa no valen'); assert.equal(bestTime(d.slice(0, 2), 5000)?.id, 's1'); assert.equal(bestTime(d, 6000)?.value, 1770); assert.equal(bestTime(d, 6001), null, 'los 10 km no dicen cuánto se tardó'); assert.equal(bestTime([d[4], d[1]].reverse(), 5000)?.id, 's1', 'si empatan, la primera vez');
  assert.deepEqual(bests(l, 'calle', 'steady'), ['1 km | 3:20 | a ritmo medio en 5 km', '3 km | 10:00 | a ritmo medio en 5 km', '5 km | 24:35 | a ritmo medio en 6 km', 'Mejor ritmo medio | 3:20 min/km', 'Más distancia | 10 km', 'Más tiempo | 29 min 30 s']);
  assert.deepEqual(bests(did([0, 'cinta', 't1800v10000i10']), 'cinta', 'steady'), ['1 km | 6:00 | a ritmo medio en 5 km', '3 km | 18:00 | a ritmo medio en 5 km', '5 km | 30:00', 'Mejor velocidad media | 10 km/h | al 1 %', 'Más distancia | 5 km | al 1 %', 'Más tiempo | 30 min | al 1 %'], 'si la distancia es justa, no hay nada que calcular');
  assert.equal(bests(did([0, 'calle', 'd42195t14400']), 'calle', 'steady').slice(0, 3).map((x) => x.split(' | ')[0]).join(), '10 km,21,1 km,42,2 km', 'las tres más largas'); assert.deepEqual(bests(did([0, 'piscina', 'd450t600']), 'piscina', 'steady').slice(0, 3), ['100 m | 2:13 | a ritmo medio en 450 m', '200 m | 4:27 | a ritmo medio en 450 m', '400 m | 8:53 | a ritmo medio en 450 m']);
  assert.deepEqual(bests(did([0, 'cinta', FOUR], [1, 'cinta', 't180v8000+t60v14000i20;t180v8000+t60v13000']), 'cinta', 'laps'), ['Más rápido en un tramo | 14 km/h | al 2 %', 'Más tiempo a ritmo fuerte | 10 min | a 12 km/h', 'Más distancia | 7 km', 'Más tiempo | 40 min'], 'en intervalos no se dan tiempos por distancia');
});
test('la cuesta, el nivel y el desnivel se dicen junto a lo demás', () => {
  const notes = (/** @type {string} */ x, /** @type {string} */ plan, /** @type {'steady' | 'laps'} */ form = 'steady') => { const d = days(did([0, x, plan]), x, form); return cardioMetrics(/** @type {any} */ (X)[x], form, d).map((m) => pointsOf(d, m)[0]?.note ?? '-'); };
  assert.deepEqual(notes('cinta', 'd5000t1800i25'), ['al 2,5 %', 'al 2,5 %', 'al 2,5 %']); assert.deepEqual(notes('cinta', 't60v8000i50+t60v12000i10;t60v8000i50+t60v12000i20', 'laps').slice(0, 2), ['entre el 1 y el 2 %', 'a 12 km/h · entre el 1 y el 2 %']); assert.deepEqual(notes('calle', 'd5000t1800c120'), Array(3).fill('120 m de desnivel'));
  assert.deepEqual(notes('estatica', 'd10000t1800l6'), ['nivel 6', '-', 'nivel 6']); assert.deepEqual(notes('comba', 't60l3+t30;t60l5+t30', 'laps'), ['niveles 3 a 5', '-', 'niveles 3 a 5']); assert.deepEqual([cardioText(5250, 'm', 'treadmill'), cardioText(5250, 'm', 'rowing'), cardioText(12_000, 'speed', 'outdoor'), cardioText(7, 'level', 'bike'), cardioText(90, 'secs', 'other')], ['5,25 km', '5.250 m', '5:00 min/km', 'Nivel 7', '1 min 30 s']);
});
test('T31-C5 · la semana suma minutos y días, los kilómetros de cada cosa por separado, y dice si falta algún tiempo', () => {
  const l = did([-1, 'cinta', 'd9000t3600'], [0, 'cinta', 'd5000t1800'], [0, 'calle', 'd3000t1230'], [2, 'bici', 'd20000t3600'], [2, 'estatica', 'd5000t600l4'], [3, 'remo', 'd2000t500'], [3, 'piscina', 'd1000'], [4, 'cinta', FOUR], [4, 'banca', '60000:10:'], [5, 'cinta', 't600+d1000'], [7, 'cinta', 'd9000t3600']);
  const w = cardioWeek(l, MON + 5 * DAY); assert.deepEqual(w, { secs: 10_730, days: 5, per: [3030, 0, 4200, 500, 2400, 600, 0], dist: [{ way: 'a pie', value: '16 km' }, { way: 'en bici', value: '25 km' }, { way: 'remando', value: '2.000 m' }, { way: 'nadando', value: '1.000 m' }], unknown: 2 });
  assert.equal(w.per.reduce((a, n) => a + n, 0), w.secs); l.sessions[1].end = /** @type {any} */ (null); assert.equal(cardioWeek(l, MON + 5 * DAY).secs, 8930, 'la que está en marcha, al terminar'); assert.deepEqual(cardioWeek(did([0, 'banca', '60000:10:'], [1, 'cinta', 'd5000t1800', 0]), MON), { secs: 0, days: 0, per: Array(7).fill(0), dist: [], unknown: 0 });
});
test('T31-C6 · las metas de cardio se cumplen cuando toca, también con uno apuntado otro día', () => {
  const at = (/** @type {any} */ g, /** @type {any} */ l, now = MON + 6 * DAY) => { const { state, value, ratio, hits, streak, best } = check({ id: 'meta', from: MON, ...g }, l, now); return [state, value, Math.floor(ratio * 1000) / 1000, hits.map((h) => h.session).join(), streak, best?.id ?? null]; }, week = { type: 'cardio', count: 150 };
  // Minutos por semana, en el límite: 149:59 no llega y 150:00 sí. Los segundos de cada uno suman.
  assert.deepEqual(at(week, did([0, 'cinta', 't5400'], [2, 'bici', 't3599'])), ['open', 149, 0.999, '', 0, null]); assert.deepEqual(at(week, did([0, 'cinta', 't5400'], [2, 'bici', 't3600'])), ['met', 150, 1, 's1', 1, null]); assert.deepEqual(at({ type: 'cardio', count: 1 }, did([0, 'cinta', 't30'], [1, 'cinta', 't30'])).slice(0, 2), ['met', 1]);
  // Las pesas no suman minutos ni el cardio, sesiones; lo del lunes que viene es de otra semana.
  assert.deepEqual(at(week, did([0, 'banca', '60000:10:'], [1, 'cinta', FOUR], [7, 'cinta', 't9000'])), ['open', 40, 0.266, 's2', 0, null]);
  // Al apuntar hoy uno de la semana pasada se cumple aquella, no esta.
  const late = did([0, 'cinta', 't5400'], [2, 'cinta', 't3600'], [8, 'cinta', 't600']); assert.deepEqual(at(week, late, MON + 9 * DAY), ['open', 10, 0.066, 's1', 1, null]);
  // Una marca: llegar a la distancia y en ese tiempo o menos, a ritmo medio. Solo de seguido.
  const five = { type: 'mark', exercise: 'cinta', dist: 5000, secs: 1500 }, one = (/** @type {string} */ plan) => at(five, did([-30, 'cinta', plan])).slice(0, 4);
  assert.deepEqual([one('d5000t1500')[0], one('d5000t1501')[0], one('d4999t1200')[0], one('d10000t3000')[0], one('d10000t3010')[0], one('d5000')[0]], ['met', 'open', 'open', 'met', 'open', 'open']); assert.deepEqual(one('d5000t1500'), ['met', 0, 1, 's0'], 'cuenta aunque sea de antes de ponerla'); assert.deepEqual([one('d5000t2000')[2], one('d2500t600')[2], one('d5000')[2], one(Array(4).fill('t600v13000').join(';'))[2]], [0.75, 0.5, 0, 0]);
  assert.equal(check({ id: 'm', from: 0, type: 'mark', exercise: 'calle', dist: 5000, secs: 1485 }, did([0, 'calle', 'd5000v12121']), MON).state, 'met', 'a 4:57 el kilómetro son 24:45 justos'); assert.deepEqual(at({ ...five, secs: null }, did([0, 'cinta', 'd4000'], [1, 'cinta', 'd5000'], [2, 'cinta', 'd6000'])), ['met', 0, 1, 's1', 0, 'i1-0']); assert.deepEqual(at({ type: 'mark', exercise: 'comba', secs: 600 }, did([0, 'comba', 't450l3'])), ['open', 0, 0.75, '', 0, 'i0-0']); assert.equal(at({ type: 'mark', exercise: 'cinta' }, did([0, 'cinta', 'd5000']))[0], 'open');
  // Deshacer o corregir la que la cumplió la deja pendiente otra vez.
  const fixed = did([-3, 'cinta', 'd5000t1500']); assert.equal(at(five, fixed)[0], 'met'); fixed.by.get('i0')?.forEach((s) => { s.legs = 'd5000t1600'; }); assert.equal(at(five, fixed)[0], 'open');
  const say = (/** @type {any} */ g) => goalText({ id: '', from: 0, ...g }, /** @type {any} */ (exercise)); assert.deepEqual([say(five), say({ ...five, secs: null }), say({ type: 'mark', exercise: 'comba', secs: 1800 }), say({ type: 'mark', exercise: 'comba' }), say(week), say({ type: 'cardio', count: 1 })], ['cinta: 5 km en 25:00', 'cinta: 5 km de seguido', 'comba: 30 min de seguido', 'comba: Sin apuntar', '150 minutos de cardio por semana', '1 minuto de cardio por semana']);
});
test('la marca que se propone es un poco más que la mejor', () => {
  const next = (/** @type {string} */ x, /** @type {string[]} */ ...plans) => nextRun(days(did(...plans.map((p, i) => /** @type {[number, string, string]} */ ([i, x, p]))), x, 'steady'), /** @type {any} */ (X)[x]);
  assert.deepEqual([next('cinta', 'd5000t1500'), next('cinta', 'd5200t1600', 'd3000t900'), next('remo', 'd500t110'), next('cinta', 'd5000'), next('cinta', 'd5200'), next('comba', 't600'), next('comba', 't700'), next('cinta'), next('piscina', 'd50t3')], [{ dist: 5000, secs: 1470 }, { dist: 5000, secs: 1530 }, { dist: 500, secs: 105 }, { dist: 5500, secs: null }, { dist: 5500, secs: null }, { dist: null, secs: 900 }, { dist: null, secs: 900 }, { dist: null, secs: 1800 }, { dist: 50, secs: 5 }]);
});
