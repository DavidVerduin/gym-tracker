/**
 * Mueve el móvil por una ruta inventada. Los puntos entran por la ubicación de prueba de Android, que ocupa el sitio del GPS para todas las aplicaciones.
 * El GPS del móvil emulado no sirve: a veces se queda colgado al apagarse, y se lleva por delante el sistema entero. La de prueba no trae altura ni velocidad: la altura llega por el barómetro.
 */
import { adb, APP, sh, sleep } from './movil.mjs';

const M = 111_195, LAT = 40.415, LON = -3.683, GPS = 'cmd location providers';
/** Un parque público. @param {number} x metros al este @param {number} y metros al norte */
const place = (x, y) => [LAT + y / M, LON + x / (M * Math.cos((LAT * Math.PI) / 180))];
export const fakeGps = () => { sh(`appops set com.android.shell android:mock_location allow; ${GPS} add-test-provider gps --supportsAltitude --supportsSpeed; ${GPS} set-test-provider-enabled gps true`); };
export const realGps = () => sh(`${GPS} remove-test-provider gps`);
export const fix = (x, y = 0, acc = 4) => sh(`${GPS} set-test-provider-location gps --location ${place(x, y).map((n) => n.toFixed(7))} --accuracy ${acc}`);
/** Presión a esa altura, para el barómetro del emulado. */
export const pressure = (alt) => adb('emu', 'sensor', 'set', 'pressure', (1013.25 * (1 - alt / 44_330.77) ** (1 / 0.190263)).toFixed(3));
/**
 * Anda en línea recta desde `from` metros durante `secs` segundos. Va con el reloj: si el equipo se retrasa, el siguiente punto está donde toca. Devuelve los metros a los que ha llegado.
 * @param {{ v: number, secs: number, from?: number, alt?: (s: number) => number }} o
 */
export async function walk({ v, secs, from = 0, alt }) {
  const start = Date.now(); let s = from;
  for (let k = 0; k <= secs; k++) { await sleep(Math.max(0, start + k * 1000 - Date.now())); s = from + (v * (Date.now() - start)) / 1000; if (alt) pressure(alt(s)); fix(s); }
  return s;
}
/** Si la aplicación está usando el GPS ahora mismo, según Android. */
export const usingGps = () => { const t = sh('dumpsys location'), now = t.slice(t.indexOf('gps provider'), t.indexOf('Historical Aggregate')); return !/ProviderRequest\[OFF\]/.test(now) && now.includes(APP); };
export const place_ = (on) => sh(`cmd location set-location-enabled ${on}`);
export const grant = (fine = true) => { sh(`pm grant ${APP} android.permission.ACCESS_COARSE_LOCATION`); if (fine) sh(`pm grant ${APP} android.permission.ACCESS_FINE_LOCATION`); };
