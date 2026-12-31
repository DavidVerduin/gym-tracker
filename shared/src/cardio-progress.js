/** Cómo va el cardio. Lo de seguido y lo hecho por intervalos van siempre por separado: juntos, la velocidad no diría nada. Todo sale de lo apuntado. */
import { CARDIO, clock, decodeLegs, distText, isCardio, isSteady, legStep, solve, speedText, totals } from './cardio.js';
import { decodePlan } from './plan.js';
import { bestOf, pointsOf, valueText } from './progress.js';
import { weekStart } from './week.js';

/** @typedef {import('./cardio.js').Cardio} Cardio */
/** @typedef {import('./cardio.js').Leg} Leg */
/** @typedef {import('./progress.js').Day} Day */
/** @typedef {import('./progress.js').Metric} Metric */
/** @typedef {{ legs?: string | null }} Lap */
/** @typedef {'steady' | 'laps'} Form */
/** Lo grabado de una serie: lo que midió y duró, y el mejor tiempo de un tramo de tantos metros. @typedef {{ dist: number, secs: number, best: (dist: number) => number | null }} Track */
/** Las rutas grabadas, por serie. @typedef {(set: string) => Track | null} Tracks */

/** Cómo se hizo. Cuenta también lo que quedó sin hacer: una vuelta de las cuatro previstas sigue siendo un entrenamiento por intervalos. @param {{ plan: string }} past @returns {Form} */
export const formOf = ({ plan }) => (isSteady(decodePlan(plan)) ? 'steady' : 'laps');
/** @param {Lap[]} rows */
const legsOf = (rows) => rows.flatMap((r) => decodeLegs(r.legs)).map(solve);

/** Los tramos fuertes: el más rápido de cada vuelta o, si no se sabe la velocidad de ninguno, el de más nivel. Si en una vuelta empatan varios, todos. @param {Lap[]} rows @param {Cardio} kind @returns {Leg[]} */
export function strong(rows, kind) {
  const laps = rows.map((r) => legsOf([r])), by = CARDIO[kind].fields.includes('speed') && laps.some((l) => l.some((x) => x.speed)) ? 'speed' : 'level';
  return laps.flatMap((l) => { const v = l.map((x) => Math.round(x[by] ?? 0)), top = Math.max(...v); return top ? l.filter((_, i) => v[i] === top) : []; });
}

const one = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
/** La cuesta, el nivel y el desnivel, que se dicen junto a la velocidad: 10 km/h en llano y en cuesta no son lo mismo. @param {Leg[]} legs */
function effort(legs) {
  const slope = legs.map((l) => (l.incline ?? 0) / 10), level = legs.flatMap((l) => (l.level ? [l.level] : [])), climb = legs.reduce((a, l) => a + (l.climb ?? 0), 0), [low, top, from, to] = [Math.min(...slope), Math.max(...slope), Math.min(...level), Math.max(...level)];
  return [top > 0 ? (low === top ? `al ${one.format(top)} %` : `entre el ${one.format(low)} y el ${one.format(top)} %`) : '', level.length ? (from === to ? `nivel ${to}` : `niveles ${from} a ${to}`) : '', climb ? `${distText(climb)} de desnivel` : ''].filter(Boolean).join(' · ');
}
/** Un valor con lo que cuesta; nada si no se sabe. @param {number | null} value @param {Leg[]} legs @param {string} [first] */
const worth = (value, legs, first = '') => (value ? { value, note: [first, effort(legs)].filter(Boolean).join(' · ') } : null);
const sum = (/** @type {Leg[]} */ l, /** @type {'dist' | 'secs'} */ f) => l.reduce((a, x) => a + (x[f] ?? 0), 0);
/** La velocidad a la que se hicieron unos tramos, contando lo que duró cada uno. @param {Leg[]} l */
function pace(l) { const known = l.filter((x) => x.dist && x.secs), secs = sum(known, 'secs'); return secs ? Math.round((sum(known, 'dist') / secs) * 3600) : null; }

/** Lo que se puede mirar de un cardio, según cómo se hizo: primero, lo que más dice. Solo sale lo que alguna vez se ha apuntado. @param {Cardio} kind @param {Form} form @param {Day[]} days @returns {Metric[]} */
export function cardioMetrics(kind, form, days) {
  const steady = form === 'steady', { fields, pace: unit } = CARDIO[kind], quick = fields.includes('speed'), all = (/** @type {import('./plan.js').Row[]} */ rows) => totals(rows.map((r) => r.legs)), name = unit === 'kmh' ? ['Velocidad', 'media'] : ['Ritmo', 'medio'];
  /** @type {Record<string, Omit<Metric, 'id'>>} */
  const by = {
    speed: { name: `${name[0]} ${steady ? name[1] : 'del tramo fuerte'}`, unit: 'speed', of: (rows) => { const l = steady ? legsOf(rows) : strong(rows, kind); return worth(steady ? all(rows).speed : pace(l), l); } },
    hard: { name: 'Tiempo a ritmo fuerte', unit: 'secs', of: (rows) => { const l = strong(rows, kind), v = quick ? pace(l) : null; return worth(Math.round(sum(l, 'secs')), l, v ? `a ${speedText(v, kind)}` : ''); } },
    level: { name: steady ? 'Nivel' : 'Nivel del tramo fuerte', unit: 'level', of: (rows) => { const value = Math.max(0, ...(steady ? legsOf(rows) : strong(rows, kind)).map((l) => l.level ?? 0)); return value ? { value } : null; } },
    dist: { name: 'Distancia', unit: 'm', of: (rows) => worth(all(rows).dist, legsOf(rows)) },
    secs: { name: 'Tiempo', unit: 'secs', of: (rows) => worth(all(rows).secs, legsOf(rows)) },
  };
  const list = (quick ? ['speed', ...(steady ? [] : ['hard']), 'dist', 'secs', 'level'] : steady ? ['secs', 'level', 'dist'] : ['hard', 'level', 'secs', 'dist']).filter((id) => id === 'speed' || id === 'hard' || fields.some((f) => f === id)).map((id) => ({ id, ...by[id] }));
  const known = list.filter((m) => days.some((d) => m.of(d.rows))); return known.length ? known : list.slice(0, 1);
}
/** @param {number} value @param {Metric['unit']} unit @param {Cardio} kind */
export const cardioText = (value, unit, kind) => (unit === 'm' ? distText(value, kind) : unit === 'speed' ? speedText(value, kind) : unit === 'level' ? `Nivel ${value}` : valueText(value, 'secs'));

const FOOT = [1000, 3000, 5000, 10_000, 21_097, 42_195], WHEELS = [5000, 10_000, 20_000, 40_000, 100_000];
/** Las distancias de las que se guarda el mejor tramo de cada ruta. */
export const MARKS = [...new Set([...FOOT, ...WHEELS])];
/** Distancias en las que se compara el tiempo. @type {Record<Cardio, number[]>} */
const RACES = { treadmill: FOOT, outdoor: FOOT, elliptical: FOOT, cycling: WHEELS, bike: WHEELS, skating: WHEELS, rowing: [500, 1000, 2000, 5000, 10_000], swimming: [50, 100, 200, 400, 800, 1500, 3000], other: [] };
/** Lo que se tardó en una distancia yendo de seguido, a ritmo medio. Nulo si no se llegó a ella o no se sabe el tiempo. @param {Leg} leg @param {number} dist */
function timeIn(leg, dist) { const l = solve(leg); return l.dist && l.secs && Math.round(l.dist) >= dist ? Math.round((l.secs * dist) / l.dist) : null; }
/** El tramo más rápido de lo grabado. Si se ha corregido a mano, manda lo escrito y la ruta no cuenta. @param {Leg} leg @param {Track | null | undefined} track @param {number} dist */
function stretch(leg, track, dist) { const l = solve(leg); return track && Math.round(l.dist ?? 0) === track.dist && Math.round(l.secs ?? 0) === track.secs ? track.best(dist) : null; }
/** El mejor tiempo en una distancia, y la distancia de la que sale. Con ruta es su tramo más rápido (`part`); sin ella, el ritmo medio. Si se ha repetido, el primero. @param {Day[]} days los de seguido @param {number} dist @param {Tracks} [tracks] @returns {{ id: string, at: number, value: number, dist: number, part?: boolean } | null} */
export function bestTime(days, dist, tracks) {
  let best = null; for (const { id, at, rows } of days) for (const r of rows) for (const l of legsOf([r])) { const mean = timeIn(l, dist), fast = r.id ? stretch(l, tracks?.(r.id), dist) : null, part = fast !== null && (mean === null || fast < mean), value = part ? fast : mean; if (value !== null && (!best || value < best.value)) best = { id, at, value, dist: Math.round(l.dist ?? 0), ...(part && { part }) }; }
  return best;
}
/** Las mejores marcas de un cardio. `value` ya va escrito. @typedef {{ id: string, name: string, value: string, note: string, at: number }} Best */
/** @param {Day[]} days los de esa forma @param {Cardio} kind @param {Form} form @param {Tracks} [tracks] @returns {Best[]} */
export function cardioBests(days, kind, form, tracks) {
  /** @type {Record<string, string>} */
  const names = { level: form === 'steady' ? 'Nivel más alto' : 'Nivel más alto en un tramo', hard: 'Más tiempo a ritmo fuerte', dist: 'Más distancia', secs: 'Más tiempo' };
  const times = form === 'laps' ? [] : RACES[kind].flatMap((d) => { const b = bestTime(days, d, tracks); return b ? [{ id: `t${d}`, name: distText(d, kind), value: clock(b.value), note: b.dist > d ? `${b.part ? 'el mejor tramo de' : 'a ritmo medio en'} ${distText(b.dist, kind)}` : '', at: b.at }] : []; }).slice(-3);
  /** @type {Metric} */
  const leg = { id: 'speed', name: 'Más rápido en un tramo', unit: 'speed', of: (rows) => legsOf(rows).reduce((/** @type {{ value: number, note: string } | null} */ a, l) => { const v = Math.round(l.speed ?? 0); return v > (a?.value ?? 0) ? worth(v, [l]) : a; }, null) };
  return [...times, ...cardioMetrics(kind, form, days).map((m) => (m.id !== 'speed' ? { ...m, name: names[m.id] } : form === 'laps' ? leg : { ...m, name: CARDIO[kind].pace === 'kmh' ? 'Mejor velocidad media' : 'Mejor ritmo medio' })).flatMap((m) => { const b = bestOf(pointsOf(days, m)); return b ? [{ id: m.id, name: m.name, value: cardioText(b.value, m.unit, kind), note: b.note ?? '', at: b.at }] : []; })];
}

/** Una marca en un cardio de seguido: 5 km en 25:00, 10 km o media hora. @param {{ dist?: number | null, secs?: number | null }} g @param {Cardio} kind */
export const runText = ({ dist, secs }, kind) => (dist ? `${distText(dist, kind)}${secs ? ` en ${clock(secs)}` : ' de seguido'}` : secs ? `${valueText(secs, 'secs')} de seguido` : 'Sin apuntar');
/** Cuánto se acerca un cardio de seguido a una marca, de 0 a 1: manda lo que más le falta. Con ruta, vale también un tramo de una salida más larga. @param {{ dist?: number | null, secs?: number | null }} g @param {string | null | undefined} legs @param {Track | null} [track] */
export function nearRun({ dist, secs }, legs, track) {
  const l = solve(decodeLegs(legs)[0]), d = Math.round(l.dist ?? 0), s = Math.round(l.secs ?? 0); if (!dist || !secs) return Math.min(1, dist ? d / dist : secs ? s / secs : 0);
  // Sin llegar a la distancia cuenta lo que faltó, y también lo lento que se iba.
  const fast = stretch(l, track, dist); return Math.max(fast ? Math.min(1, secs / fast) : 0, d && s ? Math.min(1, d / dist, secs / Math.round((s * dist) / d)) : 0);
}
/** La marca que se propone: un poco más que lo mejor hasta ahora. @param {Day[]} days los de seguido @param {Cardio} kind @param {Tracks} [tracks] @returns {{ dist: number | null, secs: number | null }} */
export function nextRun(days, kind, tracks) {
  const more = (/** @type {number} */ n, /** @type {number} */ step) => (Math.floor(n / step) + 1) * step, top = (/** @type {'dist' | 'secs'} */ f) => Math.max(0, ...days.flatMap((d) => legsOf(d.rows)).map((l) => Math.round(l[f] ?? 0)));
  const best = RACES[kind].map((dist) => ({ dist, value: bestTime(days, dist, tracks)?.value })).findLast((b) => b.value), d = top('dist'), s = top('secs');
  if (best?.value) { const step = best.value < 600 ? 5 : 30; return { dist: best.dist, secs: Math.max(step, Math.ceil(best.value / step) * step - step) }; }
  return d && !s ? { dist: more(d, legStep('dist', kind)), secs: null } : { dist: null, secs: s ? more(s, 300) : 1800 };
}

/** Los kilómetros de cada cosa no se suman: 20 en bici y 5 corriendo no son 25 de nada. @type {Record<Cardio, string>} */
const WAY = { treadmill: 'a pie', outdoor: 'a pie', cycling: 'en bici', bike: 'en bici', elliptical: 'en elíptica', rowing: 'remando', swimming: 'nadando', skating: 'patinando', other: '' };
/** `per`: segundos de cada día, de lunes a domingo. `unknown`: cuántos cardios no dicen lo que duraron, o no del todo. @typedef {{ secs: number, days: number, per: number[], dist: { way: string, value: string }[], unknown: number }} CardioWeek */
/** El cardio de la semana, en las sesiones terminadas. @param {import('./goals.js').Log} log @param {number} now @returns {CardioWeek} */
export function cardioWeek({ sessions, items, by, exercise }, now) {
  const from = weekStart(now), to = weekStart(now, 1), start = new Map(sessions.filter((s) => s.end && s.start >= from && s.start < to).map((s) => [s.id, s.start])), per = Array(7).fill(0), days = new Set(), /** @type {Map<string, { kind: Cardio, m: number }>} */ dist = new Map(); let unknown = 0;
  for (const i of items) {
    const at = start.get(i.session), kind = exercise(i.exercise)?.measure, sets = by.get(i.id); if (at === undefined || !isCardio(kind) || !sets?.length) continue;
    const t = totals(sets.map((s) => s.legs)), day = (new Date(at).getDay() + 6) % 7; per[day] += t.secs; days.add(day); if (t.noSecs) unknown++;
    if (t.dist) dist.set(WAY[kind], { kind, m: (dist.get(WAY[kind])?.m ?? 0) + t.dist });
  }
  return { secs: per.reduce((a, n) => a + n, 0), days: days.size, per, dist: [...new Set(Object.values(WAY))].flatMap((way) => { const w = dist.get(way); return w ? [{ way, value: distText(w.m, w.kind) }] : []; }), unknown };
}
