/** Duraciones y fechas, como se dicen. */
/** «52 min» o «1 h 5 min». @param {number} ms */
export function duration(ms) { const m = Math.max(0, Math.floor(ms / 60_000)), h = Math.floor(m / 60); return h ? (m % 60 ? `${h} h ${m % 60} min` : `${h} h`) : `${m} min`; }
/** Días de calendario entre dos momentos, en la hora del dispositivo. Los cambios de hora no cuentan. @param {number} from @param {number} to */
export function daysBetween(from, to) { const d = (/** @type {number} */ ms) => { const x = new Date(ms); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5; }; return d(to) - d(from); }
/** «Hoy», «Ayer», «Hace 3 días»… @param {number} from @param {number} now */
export function ago(from, now) {
  const n = Math.max(0, daysBetween(from, now)), w = Math.floor(n / 7);
  return n === 0 ? 'Hoy' : n === 1 ? 'Ayer' : n < 14 ? `Hace ${n} días` : n < 60 ? `Hace ${w} semanas` : `Hace ${Math.floor(n / 30)} meses`;
}
const day = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }), hour = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
/** «Martes, 16 de junio, de 19:00 a 20:00», o «a las 19:00» si no se sabe cuánto duró. @param {number} start @param {number} end */
export function spoken(start, end) { const d = day.format(start); return `${d[0].toUpperCase()}${d.slice(1)}, ${end > start ? `de ${hour.format(start)} a ${hour.format(end)}` : `a las ${hour.format(start)}`}`; }
