/**
 * El cronómetro de la versión web. No cuenta: guarda cuándo empezó, así que es exacto al volver a la pestaña o al recargar.
 * En la APK manda el de Android (android/…/Timer.kt), con los mismos casos: allí además no le afecta que cambien la hora.
 * @typedef {{ running: boolean, acc: number, wall: number }} Timer
 */
/** @type {Timer} */
export const STOPPED = { running: false, acc: 0, wall: 0 };

/** @param {Timer} t @param {number} now */
export const elapsed = (t, now) => t.acc + (t.running ? Math.max(0, now - t.wall) : 0);
/** Lo mismo, contado desde ahora. @param {Timer} t @param {number} now @returns {Timer} */
export const rebase = (t, now) => ({ ...t, acc: elapsed(t, now), wall: now });
/** @param {Timer} t @param {number} now @returns {Timer} */
export const toggle = (t, now) => ({ ...rebase(t, now), running: !t.running });
/** Vuelve a cero y, si estaba en marcha, sigue en marcha. @param {Timer} t @param {number} now @returns {Timer} */
export const reset = (t, now) => ({ ...t, acc: 0, wall: now });
/**
 * Han atrasado la hora: lo último que se vio vale más que la resta. Devuelve el mismo objeto si no hay nada que corregir.
 * @param {Timer} t @param {{ elapsed: number, wall: number } | null} seen @param {number} now @returns {Timer}
 */
export const correct = (t, seen, now) => (t.running && seen && now < seen.wall - 1000 ? { ...t, acc: seen.elapsed, wall: now } : t);

/** «12:34» o «1:02:03». @param {number} ms */
export function clock(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), two = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${h ? `${h}:` : ''}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
/** @param {unknown} t @returns {t is Timer} */
export const isTimer = (t) => { const x = /** @type {any} */ (t); return typeof x?.running === 'boolean' && Number.isFinite(x.acc) && x.acc >= 0 && Number.isFinite(x.wall); };
