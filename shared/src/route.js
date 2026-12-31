/**
 * Cuentas de una ruta grabada con el GPS. El GPS da un punto por segundo con varios metros de error: sumarlos tal cual da kilómetros y desnivel de más.
 * Por eso cada punto se corrige con los siete segundos de antes y de después, y la distancia se cuenta de diez en diez metros, o hasta de veinte en veinte al ir despacio.
 * `android/…/Tracker.kt` repite las cuentas en marcha para la notificación; las dos versiones se prueban con las mismas rutas (`test/rutas.json`).
 */
/** Un punto del GPS. `t`: segundos de cronómetro, sin las pausas. `acc`: metros de error. `v`: metros por segundo. `alt` y `baro`: altura según el GPS y según el barómetro. @typedef {{ t: number, lat: number, lon: number, acc: number, v?: number | null, alt?: number | null, baro?: number | null }} Fix */
/** Cómo se llega a un punto: andando desde el anterior, en línea recta por un hueco sin señal, o sin contar lo de en medio (una pausa). @typedef {'' | 'gap' | 'cut'} Via */
/** Un punto ya corregido, con los metros que se llevan. @typedef {{ t: number, lat: number, lon: number, d: number, alt: number, via: Via }} Spot */
/** De dónde sale la altura: barómetro, GPS, un mapa de alturas o de ningún sitio. @typedef {'baro' | 'gps' | 'map' | 'none'} Source */
/** @typedef {{ source: Source, secs: number, spots: Spot[] }} Route */
/** @typedef {{ lat: number, lon: number }} Place */

/** Segundos que se miran a cada lado, segundos sin señal que son un hueco, metros de error a partir de los que un punto no vale y metros por segundo por debajo de los que se está parado. */
const LAG = 7, HOLE = 20, POOR = 35, STILL = 0.4;
/** Lo más que se retrasa la distancia yendo andando: lo que se espera por cada punto y lo que se tarda en llegar al siguiente. */
const BEHIND = 25;
/** Segundos con los que se calcula el ritmo de ahora. */
const RECENT = 12;
/** Metros entre puntos guardados. Despacio hacen falta más, porque el error del GPS pesa más en cada paso. @param {number} secs lo que se tarda en recorrerlos */
const stride = (secs) => (secs > 12 ? 20 : secs > 6 ? 15 : 10);
/** Un punto intermedio es una esquina, y no se recorta, si se separa de la línea recta esta parte de lo andado. */
const BEND = 0.22;
/** Metros seguidos desde los que una subida cuenta. Sin barómetro la altura baila más. @type {Record<Source, number>} */
export const RISE = { baro: 2, gps: 10, map: 10, none: Infinity };
/** Lo más deprisa que se puede ir, en metros por segundo. Por encima es un fallo del GPS. @param {string} kind */
export const topSpeed = (kind) => (kind === 'outdoor' ? 12 : 35);

const RADIUS = 6_371_008.8, RAD = Math.PI / 180, turn = (/** @type {number} */ d) => (d > 180 ? d - 360 : d < -180 ? d + 360 : d);
/** Metros entre dos sitios cercanos. @param {Place} a @param {Place} b */
export const metres = (a, b) => RADIUS * RAD * Math.hypot(turn(b.lon - a.lon) * Math.cos(((a.lat + b.lat) / 2) * RAD), b.lat - a.lat);

/** Suma subidas y bajadas de verdad: una cuenta cuando se separa `rise` metros del último alto o del último bajo, y entonces cuenta entera. @param {number} rise */
export function relief(rise) {
  let dir = 0, from = NaN, to = NaN, low = NaN, high = NaN, up = 0, down = 0;
  return {
    /** @param {number} a */
    push(a) {
      if (dir === 0) {
        if (!(a >= low)) low = a; if (!(a <= high)) high = a;
        if (a - low >= rise) { dir = 1; from = low; to = a; } else if (high - a >= rise) { dir = -1; from = high; to = a; }
      } else if ((a - to) * dir > 0) to = a;
      else if ((to - a) * dir >= rise) { if (dir > 0) up += to - from; else down += from - to; from = to; to = a; dir = -dir; }
    },
    get up() { return up + (dir > 0 ? to - from : 0); },
    get down() { return down + (dir < 0 ? from - to : 0); },
  };
}

/**
 * El sitio más probable en el instante de `p`, según los puntos de alrededor: ajusta una curva por mínimos cuadrados, así no recorta las vueltas como haría una media.
 * En los extremos, con puntos solo a un lado, ajusta una recta. @param {Fix[]} l @param {Fix} p
 */
function smooth(l, p) {
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, x0 = 0, x1 = 0, x2 = 0, y0 = 0, y1 = 0, y2 = 0, before = 0, after = 0, aw = 0, a = 0, bw = 0, b = 0, vw = 0, v = 0;
  const cos = Math.cos(p.lat * RAD);
  for (const q of l) {
    const u = q.t - p.t; if (Math.abs(u) > LAG) continue;
    const k = 1 - (u / (LAG + 1)) ** 2, w = (k * k) / Math.max(3, q.acc) ** 2, x = turn(q.lon - p.lon) * cos, y = q.lat - p.lat, u2 = u * u;
    s0 += w; s1 += w * u; s2 += w * u2; s3 += w * u2 * u; s4 += w * u2 * u2; x0 += w * x; x1 += w * x * u; x2 += w * x * u2; y0 += w * y; y1 += w * y * u; y2 += w * y * u2;
    if (u < 0) before++; else if (u > 0) after++;
    if (q.alt != null) { aw += w; a += w * q.alt; } if (q.baro != null) { bw += w; b += w * q.baro; } if (q.v != null) { vw += w; v += w * q.v; }
  }
  let x = x0 / s0, y = y0 / s0; const flat = s0 * s2 - s1 * s1;
  if (before >= 3 && after >= 3) {
    const c0 = s2 * s4 - s3 * s3, c1 = s2 * s3 - s1 * s4, c2 = s1 * s3 - s2 * s2, det = s0 * c0 + s1 * c1 + s2 * c2;
    if (det > 0) { x = (c0 * x0 + c1 * x1 + c2 * x2) / det; y = (c0 * y0 + c1 * y1 + c2 * y2) / det; }
  } else if (flat > 1e-12) { x = (s2 * x0 - s1 * x1) / flat; y = (s2 * y0 - s1 * y1) / flat; }
  return { t: p.t, lat: p.lat + y, lon: turn(p.lon + x / cos), alt: aw ? a / aw : null, baro: bw ? b / bw : null, v: vw ? v / vw : null };
}
/** Metros de `p` a la recta que une `a` y `b`. @param {Place} a @param {Place} b @param {Place} p */
function aside(a, b, p) { const cos = Math.cos(a.lat * RAD), x = turn(b.lon - a.lon) * cos, y = b.lat - a.lat; return (RADIUS * RAD * Math.abs(x * (p.lat - a.lat) - y * turn(p.lon - a.lon) * cos)) / (Math.hypot(x, y) || 1); }

/** Va recibiendo puntos y lleva la cuenta. Cada uno cuesta lo mismo, se lleven diez minutos o cuatro horas. @param {string} kind tipo de cardio */
export function tracker(kind) {
  /** @typedef {ReturnType<typeof smooth>} Clean */
  const top = topSpeed(kind), spots = /** @type {(Spot & { gps: number | null })[]} */ ([]);
  // `win`: puntos aún en juego. `odd`: los que no cuadran con los demás. `trail`: los corregidos desde el último guardado.
  let win = /** @type {Fix[]} */ ([]), odd = /** @type {Fix[]} */ ([]), trail = /** @type {Clean[]} */ ([]), next = 0, last = -1, dist = 0, near = 0;
  let via = /** @type {Via} */ ('cut'), anchor = /** @type {Clean | null} */ (null), latest = /** @type {Clean | null} */ (null);
  let baro = /** @type {boolean | null} */ (null), hills = relief(Infinity), heights = /** @type {number[]} */ ([]);

  /** @param {Clean} q @param {Via} how */
  function keep(q, how) {
    if (baro === null) { baro = q.baro !== null; hills = relief(baro ? RISE.baro : RISE.gps); }
    const alt = (baro ? q.baro : q.alt) ?? spots.at(-1)?.alt ?? null;
    spots.push({ t: q.t, lat: q.lat, lon: q.lon, d: dist, alt: alt ?? 0, via: how, gps: q.alt }); anchor = q; near = q.t; trail = [];
    if (alt !== null) { heights.push(alt); if (heights.length > EVEN) heights.shift(); if (heights.length === EVEN) hills.push(heights.reduce((s, h) => s + h, 0) / EVEN); }
  }
  /** Suma lo andado desde el último guardado, pasando por la esquina si la hay. @param {Clean} from @param {Clean} q */
  function walk(from, q) {
    let bend = /** @type {Clean | null} */ (null), most = BEND * metres(from, q); for (const p of trail) { const m = aside(from, q, p); if (m > most) { most = m; bend = p; } }
    if (bend) { dist += metres(from, bend); keep(bend, ''); from = bend; } dist += metres(from, q); keep(q, '');
  }
  /** @param {Clean} q */
  function settle(q) {
    latest = q;
    if (!anchor) { const from = spots.at(-1); if (via === 'gap' && from) dist += metres(from, q); keep(q, via); via = ''; return; }
    const far = metres(anchor, q), step = stride(q.t - anchor.t);
    if (far < step / 2) near = q.t;
    else if (far >= step) { if (moving(q, step / 2)) { walk(anchor, q); return; } anchor = q; near = q.t; trail = []; }
    trail.push(q); if (trail.length > 2 * LAG) trail.shift();
  }
  /** Si se ha llegado hasta ahí andando y no por el baile del GPS. @param {Clean} q @param {number} m */
  const moving = (q, m) => m >= STILL * (q.t - near) && (q.v === null || q.v >= STILL);
  /** Da por buenos los que quedan, sin esperar a los siguientes. @param {Via} how */
  function close(how) {
    for (; next < win.length; next++) settle(smooth(win, win[next]));
    if (anchor && latest) { const half = stride(latest.t - anchor.t) / 2; if (metres(anchor, latest) >= half && moving(latest, half)) walk(anchor, latest); }
    win = []; trail = []; next = 0; anchor = null; latest = null; via = how;
  }
  /** @param {Fix} a @param {Fix} b */
  const fits = (a, b) => metres(a, b) <= top * (b.t - a.t) + a.acc + b.acc;
  /** @param {Fix} p */
  function take(p) {
    const was = win.at(-1); if (was && p.t - was.t > HOLE) close('gap');
    win.push(p); last = p.t; odd = [];
    while (win[next].t <= p.t - LAG) { settle(smooth(win, win[next])); next++; }
    while (win[0].t < win[next].t - LAG) { win.shift(); next--; }
  }
  return {
    /** @param {Fix} p */
    push(p) {
      if (!(p.t > last && p.acc > 0 && p.acc <= POOR && Math.abs(p.lat) <= 89 && Math.abs(p.lon) <= 180)) return;
      const was = win.at(-1) ?? null; if (!was || fits(was, p)) { take(p); return; }
      // No cuadra. Si insiste cinco veces en el sitio nuevo, el que estaba mal era el anterior: se sigue desde aquí, sin contar el salto.
      const o = odd.at(-1); if (o && !(p.t > o.t)) return; odd = o && fits(o, p) ? [...odd, p] : [p];
      if (odd.length >= 5) { const l = odd; close('cut'); for (const x of l) take(x); }
    },
    /** Una pausa: lo que se ande hasta el próximo punto no cuenta. */
    pause() { close('cut'); odd = []; },
    get dist() { return dist; },
    get up() { return hills.up; },
    get down() { return hills.down; },
    get spots() { return spots; },
    /** Metros por segundo ahora mismo, o cero si se está parado o sin señal. @param {number} t */
    speed(t) {
      const l = win.filter((p) => p.t > t - RECENT), v = l.filter((p) => p.v != null); if (l.length < 3 || t - last > 10) return 0;
      let s = 0; if (v.length * 2 >= l.length) s = v.reduce((a, p) => a + /** @type {number} */ (p.v), 0) / v.length;
      else { const n = l.length, m = l.reduce((a, p) => a + p.t, 0) / n, tt = l.reduce((a, p) => a + (p.t - m) ** 2, 0), cos = Math.cos(l[0].lat * RAD), k = (RADIUS * RAD) / tt; s = Math.hypot(l.reduce((a, p) => a + (p.t - m) * turn(p.lon - l[0].lon) * cos, 0) * k, l.reduce((a, p) => a + (p.t - m) * (p.lat - l[0].lat), 0) * k); }
      return s < STILL ? 0 : s;
    },
    /** Metros por segundo de media. La distancia va unos segundos por detrás del reloj, lo que tarda en corregirse un punto: se cuenta hasta el último, salvo que ya se esté parado. @param {number} t */
    mean(t) { const p = spots.at(-1); return p && p.d >= 10 ? p.d / Math.max(p.t, t - BEHIND) : 0; },
    /** La ruta terminada. @param {number} t segundos de cronómetro al parar @returns {Route} */
    finish(t) {
      close('cut'); const source = baro ? 'baro' : spots.some((s) => s.gps !== null) ? 'gps' : 'none';
      // El barómetro mide bien cuánto se sube, pero no a qué altura se está: eso lo pone el GPS.
      const diff = baro ? spots.filter((s) => s.gps !== null).map((s) => /** @type {number} */ (s.gps) - s.alt).sort((a, b) => a - b) : [], off = diff[diff.length >> 1] ?? 0;
      return { source, secs: Math.max(t, spots.at(-1)?.t ?? 0), spots: spots.map(({ gps: _, ...s }) => ({ ...s, alt: s.alt + off })) };
    },
  };
}
/** Una línea de lo que guarda Android: un punto («p segundos lat lon error velocidad altura barómetro»), una pausa («x») o nada, si se quedó a medias. @param {string} line @returns {Fix | 'pause' | null} */
export function readLine(line) {
  if (line === 'x') return 'pause'; const w = line.split(' '); if (w.length !== 8 || w[0] !== 'p') return null;
  const [t, lat, lon, acc, v, alt, baro] = w.slice(1).map((x) => (x === '-' || x === '' ? null : Number(x))); return t === null || lat === null || lon === null || acc === null || [t, lat, lon, acc, v, alt, baro].some((n) => Number.isNaN(n)) ? null : { t, lat, lon, acc, v, alt, baro };
}
/** Le da una línea a quien lleva la cuenta. @param {ReturnType<typeof tracker>} to @param {string} line */
export function feed(to, line) { const f = readLine(line); if (f === 'pause') to.pause(); else if (f) to.push(f); return f; }
/** Puntos seguidos con los que se promedia la altura. */
const EVEN = 5;

/** Lo subido y lo bajado hasta cada punto. El último es el total. @param {Route} r @returns {{ up: number[], down: number[] }} */
export function climbs({ source, spots }) {
  const n = spots.length, hills = relief(RISE[source]), up = new Array(n).fill(0), down = new Array(n).fill(0), half = EVEN >> 1; if (n < EVEN) return { up, down };
  let sum = 0; for (let i = 0; i < n; i++) { sum += spots[i].alt; if (i >= EVEN) sum -= spots[i - EVEN].alt; if (i >= EVEN - 1) { hills.push(sum / EVEN); up[i - half] = hills.up; down[i - half] = hills.down; } }
  for (let i = n - half; i < n; i++) { up[i] = hills.up; down[i] = hills.down; } return { up, down };
}

/** Los datos de un punto cualquiera de la ruta, a tantos metros de la salida. @param {Route} r @param {number} d */
export function at({ spots }, d) {
  let a = 0, b = spots.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (spots[m].d <= d) a = m; else b = m; }
  const p = spots[a], q = spots[b], f = q.d > p.d ? Math.min(1, Math.max(0, (d - p.d) / (q.d - p.d))) : 0, mix = (/** @type {number} */ x, /** @type {number} */ y) => x + (y - x) * f;
  return { i: a, f, t: mix(p.t, q.t), lat: mix(p.lat, q.lat), lon: mix(p.lon, q.lon), alt: mix(p.alt, q.alt) };
}
/** Metros por hora alrededor de un punto, mirando cien metros. @param {Route} r @param {number} d */
export function speedAt(r, d) { const end = r.spots.at(-1)?.d ?? 0, a = Math.max(0, Math.min(d - 50, end - 100)), b = Math.min(end, a + 100), secs = b > a ? at(r, b).t - at(r, a).t : 0; return secs > 0 ? ((b - a) / secs) * 3600 : 0; }

/** Segundos del tramo más rápido de esa distancia, esté donde esté. Nulo si la ruta no llega. @param {Pick<Route, 'spots'>} r @param {number} dist metros @returns {number | null} */
export function fastest({ spots }, dist) {
  const n = spots.length; if (n < 2 || dist <= 0 || spots[n - 1].d - spots[0].d < dist) return null; let best = Infinity;
  /** Cuándo se llegó a unos metros, entre un punto y el siguiente. @param {number} i @param {number} d */
  const when = (i, d) => { const p = spots[i], q = spots[i + 1]; return p.t + ((q.t - p.t) * (d - p.d)) / (q.d - p.d); };
  // Entre dos puntos se va siempre igual, así que el mejor tramo empieza o acaba justo en uno.
  for (let i = 0, j = 0; i < n && spots[i].d + dist <= spots[n - 1].d; i++) { const to = spots[i].d + dist; while (spots[j].d < to) j++; best = Math.min(best, (spots[j].d === to ? spots[j].t : when(j - 1, to)) - spots[i].t); }
  for (let j = n - 1, i = n - 1; j >= 0 && spots[j].d - dist >= spots[0].d; j--) { const from = spots[j].d - dist; while (spots[i].d > from) i--; best = Math.min(best, spots[j].t - (spots[i].d === from ? spots[i].t : when(i, from))); }
  return Math.round(best);
}

/** Los niveles con los que se pinta el ritmo en el mapa. */
export const TONES = 9;
/** Cómo de deprisa se iba al llegar a cada punto, comparado con el resto de la ruta: de 0, lo más lento, a `TONES - 1`. Lo muy distinto de lo demás no cuenta para la escala, y una ruta pareja sale pareja. @param {Route} r */
export function tones(r) {
  const v = r.spots.map((s) => speedAt(r, s.d)), l = [...v].sort((a, b) => a - b), part = (/** @type {number} */ k) => l[Math.round((l.length - 1) * k)] ?? 0, a = part(0.05), b = part(0.95), wide = Math.max(b - a, part(0.5) * 0.2);
  return v.map((x) => (wide ? Math.min(TONES - 1, Math.max(0, Math.round(((x - (a + b) / 2) / wide + 0.5) * (TONES - 1)))) : TONES >> 1));
}
/** La altura cada tantos metros, para dibujarla. @param {Route} r @param {number} [n] cuántas partes @returns {{ d: number, alt: number }[]} */
export function profile(r, n = 240) { const end = r.spots.at(-1)?.d ?? 0; return end && r.source !== 'none' ? Array.from({ length: n + 1 }, (_, i) => { const d = (end * i) / n; return { d, alt: at(r, d).alt }; }) : []; }
/** Metros que se puede equivocar un GPS con la altura. Si el mapa dice otra cosa, el que falla es el mapa, o el navegador al leerlo. */
const WILD = 200;
/** La misma ruta con las alturas de un mapa. Nulo si faltan demasiadas o no son de este sitio. @param {Route} r @param {(number | null)[]} alts la de cada punto @returns {Route | null} */
export function withHeights(r, alts) {
  const off = r.spots.flatMap((s, i) => { const a = alts[i]; return a === null ? [] : [Math.abs(a - s.alt)]; }).sort((a, b) => a - b); if (!off.length || off.length < r.spots.length * 0.9 || off[off.length >> 1] > WILD) return null;
  let was = /** @type {number} */ (alts.find((a) => a !== null));
  return { ...r, source: 'map', spots: r.spots.map((s, i) => ({ ...s, alt: (was = alts[i] ?? was) })) };
}

/** `whole`: si es un kilómetro entero. @typedef {{ from: number, dist: number, secs: number, up: number, down: number, whole: boolean }} Split */
/** Los parciales de cada kilómetro. Suman justo el total. @param {Route} r @returns {Split[]} */
export function splits(r) {
  const end = r.spots.at(-1)?.d ?? 0, { up, down } = climbs(r), n = Math.max(1, Math.ceil(end / 1000 - 1e-9)); if (!end) return [];
  const mark = (/** @type {number} */ k) => { if (k === n) return { d: end, t: r.secs, up: up.at(-1) ?? 0, down: down.at(-1) ?? 0 }; const { i, f, t } = at(r, k * 1000), j = Math.min(i + 1, up.length - 1); return { d: k * 1000, t, up: up[i] + (up[j] - up[i]) * f, down: down[i] + (down[j] - down[i]) * f }; };
  const all = Array.from({ length: n + 1 }, (_, k) => (k ? mark(k) : { d: 0, t: 0, up: 0, down: 0 }));
  // Se redondea lo acumulado y no cada parte: así lo que se enseña también suma el total.
  return all.slice(1).map((b, k) => { const a = all[k]; return { from: a.d, dist: b.d - a.d, secs: b.t - a.t, up: Math.round(b.up) - Math.round(a.up), down: Math.round(b.down) - Math.round(a.down), whole: b.d - a.d > 999.95 }; });
}
/** Distancia en metros, segundos, metros por hora de media y desnivel. @param {Route} r */
export function summary(r) { const dist = Math.round(r.spots.at(-1)?.d ?? 0), secs = Math.round(r.secs), c = climbs(r); return { dist, secs, speed: dist && secs ? Math.round((dist / secs) * 3600) : 0, up: Math.round(c.up.at(-1) ?? 0), down: Math.round(c.down.at(-1) ?? 0) }; }

/* Cómo se guarda: diferencias entre un punto y el siguiente, en números de tamaño variable y en base64. Diez kilómetros son unos 15 KB. */
const SOURCES = /** @type {Source[]} */ (['none', 'gps', 'baro', 'map']), VIAS = /** @type {Via[]} */ (['', 'gap', 'cut']), VERSION = 1;
/** Lo más que puede ocupar una ruta: unas veinte horas. */
export const MAX_ROUTE = 1_000_000;
const hash = (/** @type {ArrayLike<number>} */ b, /** @type {number} */ n) => { let h = 0x811c9dc5; for (let i = 0; i < n; i++) h = Math.imul(h ^ b[i], 0x01000193) >>> 0; return h; };
/** @param {Route} r */
export function encodeRoute({ source, secs, spots }) {
  /** @type {number[]} */ const out = [VERSION, SOURCES.indexOf(source)];
  const num = (/** @type {number} */ n) => { while (n >= 128) { out.push((n % 128) | 128); n = Math.floor(n / 128); } out.push(n); }, both = (/** @type {number} */ n) => num(n < 0 ? -2 * n - 1 : 2 * n);
  num(Math.round(secs * 10)); num(spots.length); let was = [0, 0, 0, 0, 0];
  for (const s of spots) { const now = [Math.round(s.t * 10), Math.round(s.lat * 1e6), Math.round(s.lon * 1e6), Math.round(s.d * 10), Math.round(s.alt * 10)]; num((now[0] - was[0]) * 3 + VIAS.indexOf(s.via)); both(now[1] - was[1]); both(now[2] - was[2]); num(now[3] - was[3]); both(now[4] - was[4]); was = now; }
  const h = hash(out, out.length); for (const k of [24, 16, 8, 0]) out.push((h >>> k) & 255);
  let text = ''; for (let i = 0; i < out.length; i += 4096) text += String.fromCharCode(...out.slice(i, i + 4096)); return btoa(text);
}
/** De dónde sale la altura de una ruta guardada, sin leerla entera. @param {string} text @returns {Source | undefined} */
export const sourceOf = (text) => SOURCES[atob(text.slice(0, 4)).charCodeAt(1)];
/** La ruta guardada, o null si está estropeada. @param {unknown} text @returns {Route | null} */
export function decodeRoute(text) {
  if (typeof text !== 'string' || text.length > MAX_ROUTE || !/^[A-Za-z0-9+/]+={0,2}$/.test(text) || text.length % 4) return null;
  const raw = atob(text), b = Uint8Array.from(raw, (c) => c.charCodeAt(0)), end = b.length - 4; let i = 2, bad = false;
  if (end < 4 || b[0] !== VERSION || !SOURCES[b[1]] || hash(b, end) !== ((b[end] << 24) | (b[end + 1] << 16) | (b[end + 2] << 8) | b[end + 3]) >>> 0) return null;
  const num = () => { let n = 0, k = 1; for (;;) { if (i >= end || k > 2 ** 42) { bad = true; return 0; } const x = b[i++]; n += (x & 127) * k; if (x < 128) return n; k *= 128; } }, both = () => { const n = num(); return n % 2 ? -(n + 1) / 2 : n / 2; };
  const secs = num() / 10, n = num(); if (n > end) return null; /** @type {Spot[]} */ const spots = []; let t = 0, lat = 0, lon = 0, d = 0, alt = 0;
  for (let k = 0; k < n && !bad; k++) { const x = num(), via = VIAS[x % 3]; t += Math.floor(x / 3); lat += both(); lon += both(); d += num(); alt += both(); if (Math.abs(lat) > 90e6 || Math.abs(lon) > 180e6) return null; spots.push({ t: t / 10, lat: lat / 1e6, lon: lon / 1e6, d: d / 10, alt: alt / 10, via }); }
  return bad || i !== end || secs < (spots.at(-1)?.t ?? 0) ? null : { source: SOURCES[b[1]], secs, spots };
}
