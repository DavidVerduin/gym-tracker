/** Rutas inventadas, con el error de un GPS. Ninguna es de una persona. El azar sale de `seed`: la misma semilla da siempre la misma ruta. */
/** @typedef {import('../src/route.js').Fix} Fix */
const M = 111_195.08, LAT = 40.4, LON = -3.7;
/** Coordenadas de un punto a tantos metros al este y al norte del origen. @param {number} x @param {number} y */
export const place = (x, y) => ({ lat: LAT + y / M, lon: LON + x / (M * Math.cos((LAT * Math.PI) / 180)) });
/** Dónde se está tras andar `s` metros. La pista es de 400 m. */
export const SHAPES = {
  parado: () => [0, 0],
  recta: (/** @type {number} */ s) => [s, 0],
  curva: (/** @type {number} */ s) => [200 * Math.sin(s / 200), 200 * (1 - Math.cos(s / 200))],
  idaYVuelta: (/** @type {number} */ s) => [s < 2000 ? s : 4000 - s, 0],
  pista: (/** @type {number} */ s) => { const R = 100 / Math.PI, q = s % 400; if (q < 100) return [q, 0]; if (q < 200) return [100 + R * Math.sin((q - 100) / R), R * (1 - Math.cos((q - 100) / R))]; if (q < 300) return [300 - q, 2 * R]; return [-R * Math.sin((q - 300) / R), R * (1 + Math.cos((q - 300) / R))]; },
  calles: (/** @type {number} */ s) => { const k = Math.floor(s / 120), r = s % 120, x = Math.ceil(k / 2) * 120, y = Math.floor(k / 2) * 120; return k % 2 ? [x, y + r] : [x + r, y]; },
};
/** @param {number} seed */
export function chance(seed) { let s = seed * 7919 + 13; const one = () => { s = (Math.imul(s, 1_103_515_245) + 12_345) & 0x7fffffff; return (s + 1) / 0x80000001; }; for (let i = 0; i < 5; i++) one(); return () => Math.sqrt(-2 * Math.log(one())) * Math.cos(2 * Math.PI * one()); }

/**
 * Un punto por segundo. `error`: metros de error. `slow`: segundos que tarda en cambiar el error, 0 si cada punto falla por su cuenta. `doppler`: con la velocidad que da el GPS.
 * @param {keyof typeof SHAPES} shape @param {{ v: number, seed: number, total?: number, secs?: number, error?: number, slow?: number, doppler?: boolean, baro?: boolean, alt?: (s: number) => number, stopAt?: number, stop?: number, change?: { at: number, v: number } }} o @returns {Generator<Fix>}
 */
export function* noisy(shape, { v, seed, total = Infinity, secs = Infinity, error = 5, slow = 0, doppler = false, baro = false, alt = () => 650, stopAt = Infinity, stop = 0, change }) {
  // «5 m de precisión» quiere decir que dos de cada tres puntos caen a menos de 5 m: en cada eje es un tercio menos.
  const g = chance(seed), size = error / 1.51, keep = slow ? Math.exp(-1 / slow) : 0, fresh = Math.sqrt(1 - keep * keep) * size; let ex = g() * size, ey = g() * size, s = 0, stopped = 0;
  for (let t = 0; t <= secs && s <= total; t++) {
    const [x, y] = SHAPES[shape](s), still = s >= stopAt && stopped < stop, now = still ? 0 : change && s >= change.at ? change.v : v;
    yield { t, ...place(x + ex, y + ey), acc: Math.max(1, error), alt: alt(s) + g() * 3, ...(baro ? { baro: alt(s) - 37 + g() * 0.3 } : {}), ...(doppler ? { v: Math.abs(now + g() * 0.1) } : {}) };
    ex = ex * keep + g() * fresh; ey = ey * keep + g() * fresh; if (still) stopped++; else s += now;
  }
}
