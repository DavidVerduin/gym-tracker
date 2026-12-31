/**
 * Datos y cuentas del cardio. Un cardio tiene vueltas, como las pesas tienen series, y cada vuelta lleva uno o varios tramos.
 * «5 km andando» es una vuelta de un tramo; «4 × (7:30 a 10 + 2:30 a 12)» son cuatro vueltas de dos. Se guarda solo lo que se escribe: lo que sale de una cuenta, no.
 */
/** Distancia en metros, tiempo en segundos, velocidad en metros por hora, inclinación en décimas de punto, desnivel en metros y nivel de la máquina. Lo que no se sabe es null. @typedef {{ dist: number | null, secs: number | null, speed: number | null, incline: number | null, climb: number | null, level: number | null }} Leg */
/** @typedef {keyof Leg} LegField */
/** @typedef {'treadmill' | 'outdoor' | 'cycling' | 'bike' | 'elliptical' | 'rowing' | 'swimming' | 'skating' | 'other'} Cardio */
/** Cómo se dice la velocidad: por hora, o el tiempo que se tarda en un kilómetro, en 500 m o en 100 m. Es el mismo dato. @typedef {'kmh' | 'km' | '500' | '100'} Pace */

/** Qué se apunta en cada tipo y cómo. `metres`: la distancia se escribe en metros. @type {Record<Cardio, { name: string, fields: LegField[], pace: Pace, metres?: true }>} */
export const CARDIO = {
  treadmill: { name: 'Cinta', fields: ['dist', 'secs', 'speed', 'incline'], pace: 'kmh' },
  outdoor: { name: 'A pie, fuera', fields: ['dist', 'secs', 'speed', 'climb'], pace: 'km' },
  cycling: { name: 'Bici, fuera', fields: ['dist', 'secs', 'speed', 'climb'], pace: 'kmh' },
  bike: { name: 'Bici estática', fields: ['secs', 'dist', 'level'], pace: 'kmh' },
  elliptical: { name: 'Elíptica', fields: ['secs', 'dist', 'level'], pace: 'kmh' },
  rowing: { name: 'Remo', fields: ['dist', 'secs', 'speed', 'level'], pace: '500', metres: true },
  swimming: { name: 'Natación', fields: ['dist', 'secs', 'speed'], pace: '100', metres: true },
  skating: { name: 'Patines', fields: ['dist', 'secs', 'speed', 'climb'], pace: 'kmh' },
  other: { name: 'Otro, por tiempo', fields: ['secs', 'level'], pace: 'kmh' },
};
/** @param {unknown} m @returns {m is Cardio} */
export const isCardio = (m) => typeof m === 'string' && Object.hasOwn(CARDIO, m);
/** Si se hace al aire libre, donde el GPS puede grabar la ruta. @param {unknown} m */
export const isOutside = (m) => m === 'outdoor' || m === 'cycling' || m === 'skating';

export const MAX_LEGS = 10;
/** Cómo se guarda cada dato y entre qué valores. @type {[LegField, string, number, number][]} */
const CODE = [['dist', 'd', 1, 1_000_000], ['secs', 't', 1, 86_400], ['speed', 'v', 100, 150_000], ['incline', 'i', 0, 400], ['climb', 'c', 0, 20_000], ['level', 'l', 0, 99]];
/** @type {Record<string, [number, number]>} */
const LIMITS = Object.fromEntries(CODE.map(([f, , min, max]) => [f, [min, max]])), NUM = '(0|[1-9]\\d{0,6})', LEG = new RegExp(`^${CODE.map(([, c]) => `(?:${c}${NUM})?`).join('')}$`), NONE = '_';
/** @returns {Leg} */
export const emptyLeg = () => ({ dist: null, secs: null, speed: null, incline: null, climb: null, level: null });

/** «t450v10000+t150v12000» es una vuelta de 7:30 a 10 km/h y 2:30 a 12. Un tramo sin nada es «_». @param {Leg[]} l */
export const encodeLegs = (l) => l.map((x) => CODE.map(([f, c]) => (x[f] === null ? '' : c + x[f])).join('') || NONE).join('+');
/** @param {string | null | undefined} t @returns {Leg[]} */
export const decodeLegs = (t) => (t || NONE).split('+').map((p) => { const m = LEG.exec(p), out = emptyLeg(); CODE.forEach(([f], i) => { out[f] = m?.[i + 1] === undefined ? null : Number(m[i + 1]); }); return out; });
/** Con distancia, tiempo y velocidad a la vez, uno sobra y podría no cuadrar con los otros dos: nunca se guardan los tres. @param {unknown} v */
export function isLegs(v) {
  if (typeof v !== 'string') return false; const l = v.split('+');
  return l.length <= MAX_LEGS && l.every((p) => { if (p === NONE) return true; const m = LEG.exec(p); return Boolean(p && m) && !(m?.[1] && m[2] && m[3]) && CODE.every(([, , min, max], i) => m?.[i + 1] === undefined || (Number(m[i + 1]) >= min && Number(m[i + 1]) <= max)); });
}

/** El tercero de distancia, tiempo y velocidad, sin redondear. Nulo si falta más de uno o ya están todos. @param {Leg} l @returns {{ field: 'dist' | 'secs' | 'speed', value: number } | null} */
export function derived({ dist, secs, speed }) {
  if (dist && secs && !speed) return { field: 'speed', value: (dist / secs) * 3600 };
  if (dist && speed && !secs) return { field: 'secs', value: (dist / speed) * 3600 };
  return secs && speed && !dist ? { field: 'dist', value: (speed * secs) / 3600 } : null;
}
/** El tramo con el tercero puesto, sin redondear. @param {Leg} l @returns {Leg} */
export const solve = (l) => { const d = derived(l); return d ? { ...l, [d.field]: d.value } : l; };
/**
 * Escribe un dato en un tramo. La distancia es lo que se decide: si uno de los tres tiene que dejar sitio, es el tiempo o la velocidad.
 * @param {Leg} l @param {LegField} field @param {number | null} value @returns {Leg}
 */
export function put(l, field, value) {
  const out = { ...l, [field]: value }; if (value === null || !(out.dist && out.secs && out.speed)) return out;
  out[field === 'secs' ? 'speed' : 'secs'] = null; return out;
}
/** Deja solo lo que se apunta en ese tipo, por si el ejercicio cambia de uno a otro. @param {Leg} l @param {Cardio} kind @returns {Leg} */
export const only = (l, kind) => { const out = emptyLeg(); for (const f of CARDIO[kind].fields) out[f] = l[f]; return out; };
/** Cambia un tramo de una vuelta. Las que no lo tienen se quedan igual. @param {string | null | undefined} legs @param {number} i @param {(l: Leg) => Leg} to */
export const editLeg = (legs, i, to) => encodeLegs(decodeLegs(legs).map((l, k) => (k === i ? to(l) : l)));
/** Un tramo más, en blanco. @param {string | null | undefined} legs */
export const addLeg = (legs) => { const l = decodeLegs(legs); return encodeLegs(l.length < MAX_LEGS ? [...l, emptyLeg()] : l); };
/** Quita un tramo, salvo que sea el único. @param {string | null | undefined} legs @param {number} i */
export const dropLeg = (legs, i) => { const l = decodeLegs(legs); return encodeLegs(l.length > 1 ? l.filter((_, k) => k !== i) : l); };
/** De seguido es una sola vuelta de un solo tramo. Todo lo demás son intervalos. @param {{ legs?: string | null }[]} rows */
export const isSteady = (rows) => rows.length === 1 && decodeLegs(rows[0].legs).length === 1;
/** La subida, como se apunta: nada si no la hay. @param {number} up */
export const climbOf = (up) => Math.min(LIMITS.climb[1], Math.max(0, Math.round(up))) || null;
/** Lo que se apunta de una ruta grabada: distancia, tiempo y subida. El ritmo sale de los dos primeros. @param {{ dist: number, secs: number, up: number }} r */
export const legsOf = ({ dist, secs, up }) => { const fit = (/** @type {number} */ n, /** @type {LegField} */ f) => { const [min, max] = LIMITS[f], v = Math.min(max, Math.round(n)); return v >= min ? v : null; }; return encodeLegs([{ ...emptyLeg(), dist: fit(dist, 'dist'), secs: fit(secs, 'secs'), climb: climbOf(up) }]); };
/** Si se sabe cuánto se ha hecho: con la distancia o el tiempo basta. @param {string | null | undefined} legs */
export const isKnown = (legs) => decodeLegs(legs).every((l) => l.dist !== null || l.secs !== null);

/** `speed`: la media, solo si se saben la distancia y el tiempo de todo. `noDist` y `noSecs`: tramos a los que les falta. @typedef {{ dist: number, secs: number, speed: number | null, climb: number, noDist: number, noSecs: number }} Totals */
/** Lo que suman varias vueltas. Se redondea al final, para no perder metros por el camino. @param {(string | null | undefined)[]} laps @returns {Totals} */
export function totals(laps) {
  const all = laps.flatMap((x) => decodeLegs(x)).map(solve), sum = (/** @type {LegField} */ f) => all.reduce((a, l) => a + (l[f] ?? 0), 0), without = (/** @type {LegField} */ f) => all.filter((l) => !l[f]).length;
  const dist = sum('dist'), secs = sum('secs'), noDist = without('dist'), noSecs = without('secs');
  return { dist: Math.round(dist), secs: Math.round(secs), speed: all.length && !noDist && !noSecs ? Math.round((dist / secs) * 3600) : null, climb: sum('climb'), noDist, noSecs };
}

/** Metros que se recorren en ese tiempo según el ritmo, y hasta cuántos segundos se admite: más despacio, los segundos dejarían de salir exactos. @type {Record<Exclude<Pace, 'kmh'>, [number, number]>} */
const PER = { km: [1000, 1800], 500: [500, 1200], 100: [100, 599] };
/** Segundos por tramo de ritmo a metros por hora, y al revés. Es la misma cuenta. @param {number} n @param {Exclude<Pace, 'kmh'>} pace */
export const flip = (n, pace) => (PER[pace][0] * 3600) / n;

const fine = (/** @type {number} */ n, /** @type {number} */ digits) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: digits, useGrouping: 'always' }).format(n);
/** «7:30» o «1:02:00». @param {number} secs */
export function clock(secs) { const s = Math.round(secs), h = Math.floor(s / 3600), two = (/** @type {number} */ n) => String(n).padStart(2, '0'), m = Math.floor((s % 3600) / 60); return `${h ? `${h}:${two(m)}` : m}:${two(s % 60)}`; }
/** «5,25 km» o «400 m». Nadando y remando, siempre en metros. @param {number} m @param {string} [kind] */
export const distText = (m, kind) => (m < 1000 || (isCardio(kind) && CARDIO[kind].metres) ? `${fine(m, 0)} m` : `${fine(m / 1000, 2)} km`);
/** Solo la cifra: «10,5» o «5:43». @param {number} speed @param {Pace} pace */
const bare = (speed, pace) => (pace === 'kmh' ? fine(speed / 1000, 1) : clock(flip(speed, pace)));
export const PACE = { kmh: 'km/h', km: 'min/km', 500: 'por 500 m', 100: 'por 100 m' };
/** «10,5 km/h» o «5:43 min/km». @param {number} speed @param {Cardio} kind */
export const speedText = (speed, kind) => `${bare(speed, CARDIO[kind].pace)} ${PACE[CARDIO[kind].pace]}`;

/** @param {Leg} l */
const extras = ({ incline, level, climb }) => [incline ? `al ${fine(incline / 10, 1)} %` : '', level === null ? '' : `nivel ${level}`, climb ? `${fine(climb, 0)} m de desnivel` : ''].filter(Boolean);
/** Un cardio de seguido, con todo lo que se sabe de él: «5 km · 30:00 · 10 km/h · al 1 %». @param {Leg} l @param {Cardio} kind */
function whole(l, kind) {
  const x = solve(l), shown = CARDIO[kind].fields.includes('speed');
  return [x.dist ? distText(x.dist, kind) : '', x.secs ? clock(x.secs) : '', x.speed && shown ? speedText(x.speed, kind) : '', ...extras(l)].filter(Boolean).join(' · ') || 'Sin apuntar';
}
/** Un tramo de una vuelta, tal como se escribió: «7:30 a 10 al 2 %» o «400 m en 1:30». @param {Leg} l @param {Cardio} kind @param {boolean} unit */
function short(l, kind, unit) {
  const { pace } = CARDIO[kind], much = [l.dist ? distText(l.dist, kind) : '', l.secs ? clock(l.secs) : ''].filter(Boolean).join(' en ') || '?', [first, ...rest] = extras(l), speed = l.speed ? ` a ${bare(l.speed, pace)}${unit ? ` ${PACE[pace]}` : ''}` : '';
  return `${much}${speed}${first ? `${first.startsWith('nivel') ? ' a' : first.startsWith('al') ? '' : ','} ${first}` : ''}${rest.map((r) => `, ${r}`).join('')}`;
}
/** Una vuelta. La unidad va una sola vez, en el último tramo que la necesita. @param {Leg[]} legs @param {Cardio} kind */
function lapText(legs, kind) { const last = legs.map((l) => Boolean(l.speed)).lastIndexOf(true); return legs.map((l, i) => short(l, kind, i === last)).join(' + '); }
/** Varias vueltas, juntando las seguidas que son iguales: «4 × (7:30 a 10 + 2:30 a 12 km/h)». @param {(string | null | undefined)[]} laps @param {Cardio} kind */
export function lapsText(laps, kind) {
  /** @type {{ legs: string, n: number }[]} */
  const groups = []; for (const x of laps) { const legs = x || NONE, g = groups.at(-1); if (g?.legs === legs) g.n++; else groups.push({ legs, n: 1 }); }
  return groups.map(({ legs, n }) => { const l = decodeLegs(legs), t = l.length === 1 && laps.length === 1 ? whole(l[0], kind) : lapText(l, kind); return n === 1 ? t : `${n} × ${l.length > 1 ? `(${t})` : t}`; }).join(' · ') || 'Sin apuntar';
}

/** Lo que se escribe a mano en un tramo: «5,25» km, «1500» m, «30» minutos, «7:30», «1:02:00» o «5:43» de ritmo. El teclado de números no tiene «:», así que «7,30» también es 7:30, y «7,5», siete minutos y medio. Vacío es null, y lo que no se entiende o es imposible, undefined. @param {string} text @param {LegField} field @param {Cardio} kind @returns {number | null | undefined} */
export function readLeg(text, field, kind) {
  const t = text.trim().replace(',', '.'), { pace, metres } = CARDIO[kind], paced = field === 'speed' && pace !== 'kmh'; if (!t) return null;
  let n = NaN;
  if (field === 'secs' || paced) { const half = /^(\d{1,4})\.(\d)$/.exec(t), m = /^(?:(\d{1,2}):(?=\d{2}:))?(\d{1,4})(?::([0-5]\d))?$/.exec(t.replace(/[.,]/g, ':')); if (half) n = Number(t) * 60; else if (m && !(m[1] && Number(m[2]) > 59)) n = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0); }
  else if (/^\d{1,7}(\.\d{1,3})?$/.test(t)) n = Number(t) * (field === 'dist' && !metres ? 1000 : field === 'speed' ? 1000 : field === 'incline' ? 10 : 1);
  if (paced && n) n = n > PER[pace][1] ? NaN : flip(n, pace);
  // Cero metros, o cero minutos, es lo mismo que no haberlo apuntado.
  const r = Math.round(n), [min, max] = LIMITS[field]; return r === 0 && min > 0 ? null : r >= min && r <= max ? r : undefined;
}
/** @param {number | null | undefined} n @param {LegField} field @param {Cardio} kind */
export function showLeg(n, field, kind) {
  const { pace, metres } = CARDIO[kind], plain = (/** @type {number} */ x, /** @type {number} */ d) => String(Number(x.toFixed(d))).replace('.', ','); if (n === null || n === undefined) return '';
  return field === 'secs' ? clock(n) : field === 'speed' ? (pace === 'kmh' ? plain(n / 1000, 2) : clock(flip(n, pace))) : field === 'dist' && !metres ? plain(n / 1000, 3) : field === 'incline' ? plain(n / 10, 1) : plain(n, 0);
}
/** Cuánto cambia cada toque en «+». El ritmo va al revés: menos segundos es más deprisa. @param {LegField} field @param {Cardio} kind */
export const legStep = (field, kind) => (field === 'dist' ? (kind === 'swimming' ? 50 : CARDIO[kind].metres ? 100 : 500) : field === 'secs' ? 60 : field === 'speed' ? 500 : field === 'incline' ? 5 : field === 'climb' ? 10 : 1);
/** Un toque en «+» o «−». Parte de lo que se ve, aunque salga de una cuenta. Los ritmos cambian de cinco en cinco segundos. Por debajo del mínimo se queda en blanco. @param {number | null} now @param {LegField} field @param {Cardio} kind @param {number} by veces, con signo @returns {number | null} */
export function nudge(now, field, kind, by) {
  const { pace } = CARDIO[kind], [min, max] = LIMITS[field], clip = (/** @type {number} */ n) => { const r = Math.min(max, Math.round(n)); return r >= min ? r : min ? null : 0; };
  if (now === null && by < 0) return null;
  if (field === 'speed' && pace !== 'kmh') { const s = now ? Math.round(flip(now, pace)) : pace === 'km' ? 360 : pace === '500' ? 150 : 135, to = Math.round(s / 5 + by) * 5; return clip(flip(Math.min(PER[pace][1], Math.max(30, to)), pace)); }
  const step = legStep(field, kind); if (now === null) return field === 'speed' ? (kind === 'cycling' ? 20_000 : 8000) : clip(step * by);
  // Se va de marca en marca: de 5,27 km, a 5,5.
  return clip((by > 0 ? Math.floor(now / step + 1e-9) : Math.ceil(now / step - 1e-9)) * step + by * step);
}
