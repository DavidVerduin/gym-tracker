/** Lo que se necesita saber de una ruta sin leerla entera: sus mejores tiempos y su dibujo. Con años de rutas, leerlas todas para pintar una lista tardaría. */
import { MARKS } from './cardio-progress.js';
import { fastest, summary } from './route.js';

/** `v`: con qué cuentas se hizo; si cambian, se repite. `fast`: segundos del mejor tramo de cada distancia. `shape`: el dibujo, en un cuadro de 100 por 100. @typedef {{ v: number, dist: number, secs: number, fast: Record<number, number>, shape: string }} Brief */
export const BRIEF = 1;
/** @param {import('./route.js').Route} r @returns {Brief} */
export function brief(r) {
  const { dist, secs } = summary(r);
  return { v: BRIEF, dist, secs, fast: Object.fromEntries(MARKS.flatMap((d) => { const t = fastest(r, d); return t === null ? [] : [[d, t]]; })), shape: shape(r.spots) };
}
const SIDE = 100, EDGE = 8;
/** El dibujo de una ruta en pocos trazos. @param {import('./route.js').Spot[]} spots @param {number} [most] puntos que se dibujan, más o menos */
export function shape(spots, most = 80) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity; for (const p of spots) { w = Math.min(w, p.lon); e = Math.max(e, p.lon); s = Math.min(s, p.lat); n = Math.max(n, p.lat); }
  const k = Math.cos((((s + n) / 2) * Math.PI) / 180), scale = (SIDE - 2 * EDGE) / Math.max((e - w) * k, n - s, 1e-5), step = Math.ceil(spots.length / most) || 1, x = (/** @type {number} */ v) => +(SIDE / 2 + (v - (w + e) / 2) * k * scale).toFixed(1), y = (/** @type {number} */ v) => +(SIDE / 2 - (v - (s + n) / 2) * scale).toFixed(1);
  // Los extremos de cada trozo salen siempre: entre uno y otro hubo una pausa.
  return spots.map((p, i) => { const start = !i || p.via === 'cut'; return start || i % step === 0 || i === spots.length - 1 || spots[i + 1].via === 'cut' ? `${start ? 'M' : 'L'}${x(p.lon)} ${y(p.lat)}` : ''; }).join('');
}
