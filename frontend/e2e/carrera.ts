import type { Page } from '@playwright/test';
import { music, native, timer } from './native';

type Phone = { id: string | null; kind: string; open: boolean; permission: string; on: boolean; place: { lat: number; lon: number; acc: number } | null; free: boolean; brand: string; elapsed: number; lines: string[]; answer: string; fail: string; clock: { running: boolean; elapsed: number; at: number } };
/**
 * Un Android de mentira que graba rutas: se le dan los puntos y contesta como `RoutePlugin.kt` y `TimerPlugin.kt`. Lo grabado sobrevive a una recarga, como el fichero del móvil.
 * `answer`: lo que se contesta al pedir el permiso. `fail`: la orden que falla, como si Android cerrara la aplicación en ese momento.
 */
export async function phone(page: Page, init: Partial<Phone> = {}) {
  const none = { get: null };
  await native(page, { Timer: timer, Music: music({ allowed: true, playing: true, title: 'Canción de prueba', artist: 'Nadie' }), Screen: { awake: null }, Version: { get: { code: 999999 } }, Link: none, Route: { get: null, read: null, allow: null, watch: null, start: null, finish: null, clear: null, settings: null, battery: null } });
  await page.addInitScript((init) => {
    const w = window as any, KEY = 'telefono', { nativePromise } = w.Capacitor, s: Phone = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') ?? { id: null, kind: 'outdoor', open: false, permission: 'granted', on: true, place: { lat: 40.4153, lon: -3.6835, acc: 4 }, free: true, brand: 'google', elapsed: 0, lines: [], answer: 'granted', fail: '', clock: { running: false, elapsed: 0, at: Date.now() }, ...init };
    const keep = () => sessionStorage.setItem(KEY, JSON.stringify(s)), route = (extra = {}) => { const { lines, answer, fail, clock, ...r } = s; return { ...r, recording: s.open, count: lines.length, ...extra }; }, time = () => ({ allowed: true, ...s.clock });
    const tell = (line?: string) => { keep(); w.tell('Route', route(line === undefined ? {} : { line })); }, beat = () => { keep(); w.tell('Timer', time()); }, now = () => { const c = s.clock; return c.elapsed + (c.running ? Date.now() - c.at : 0); };
    const turn = (running: boolean) => { s.clock = { running, elapsed: now(), at: Date.now() }; if (!running && s.open) { s.lines.push('x'); tell('x'); } beat(); };
    const Timer: Record<string, () => unknown> = { get: time, toggle: () => { turn(!s.clock.running); return time(); }, reset: () => { s.clock = { running: s.clock.running, elapsed: 0, at: Date.now() }; beat(); return time(); }, hide: () => { s.clock = { running: false, elapsed: 0, at: Date.now() }; beat(); return time(); }, allow: time };
    const Route: Record<string, (o: any) => unknown> = {
      get: () => route(), read: ({ from }) => route({ lines: s.lines.slice(from).join('\n') }), watch: () => route(), settings: () => null, battery: () => null,
      allow: () => { s.permission = s.answer; tell(); return route(); },
      start: ({ id, kind }) => { Object.assign(s, { id, kind, open: true, lines: [], clock: { running: true, elapsed: 0, at: Date.now() } }); tell(); beat(); return route(); },
      finish: () => { if (s.clock.running) turn(false); s.open = false; s.elapsed = s.clock.elapsed; tell(); return route({ lines: s.lines.join('\n') }); },
      clear: (o) => { if (o?.id && o.id !== s.id) return route(); Object.assign(s, { id: null, open: false, lines: [], elapsed: 0 }); tell(); return route(); },
    };
    w.Capacitor.nativePromise = async (plugin: string, method: string, o: unknown) => { const f = plugin === 'Route' ? Route[method] : plugin === 'Timer' ? Timer[method] : null; if (!f) return nativePromise(plugin, method, o); w.orders.push(`${plugin}.${method}`); if (s.fail === `${plugin}.${method}`) throw new Error('Cerrada'); return f(o); };
    w.phone = {
      /** Llegan puntos, de uno en uno. El cronómetro va con ellos. */
      walk: (lines: string[]) => { for (const l of lines) { const [, t, lat, lon, acc] = l.split(' ').map(Number); s.lines.push(l); s.place = { lat, lon, acc }; s.clock = { running: true, elapsed: t * 1000, at: Date.now() }; keep(); w.tell('Route', route({ line: l })); } beat(); },
      /** Lo mismo con la aplicación cerrada: nadie se entera. */
      alone: (lines: string[]) => { for (const l of lines) { const [, t, lat, lon, acc] = l.split(' ').map(Number); s.lines.push(l); s.place = { lat, lon, acc }; s.clock = { running: true, elapsed: t * 1000, at: Date.now() }; } keep(); },
      set: (o: Partial<Phone>) => { Object.assign(s, o); tell(); }, press: () => turn(!s.clock.running), state: () => structuredClone(s),
    };
    keep();
  }, init);
}
const call = (page: Page, f: string, x?: unknown) => page.evaluate(([f, x]) => (window as any).phone[f as string](x), [f, x] as const);
export const walk = (page: Page, lines: string[]) => call(page, 'walk', lines);
export const alone = (page: Page, lines: string[]) => call(page, 'alone', lines);
export const set = (page: Page, o: Partial<Phone>) => call(page, 'set', o);
/** Se pulsa «Pausa» o «Seguir» en la notificación. */
export const press = (page: Page) => call(page, 'press');
export const phoneState = (page: Page): Promise<Phone> => call(page, 'state');

/** Lo que daría el GPS en una vuelta inventada por un parque, un punto por segundo. @param speed metros por segundo; puede cambiar según lo andado */
export function fixes({ metres = 3200, speed = (() => 3) as (d: number) => number, alt = (d: number) => 660 + 15 * Math.sin(d / 400), from = 0, acc = 4 } = {}) {
  const r = 420, out: string[] = []; let d = 0;
  for (let t = from; d <= metres; t++) { const a = d / r, v = speed(d); out.push(`p ${t} ${(40.4153 + (r * Math.sin(a)) / 111_195).toFixed(7)} ${(-3.6835 + (r * Math.cos(a)) / (111_195 * Math.cos((40.4153 * Math.PI) / 180))).toFixed(7)} ${acc} ${v.toFixed(2)} ${(alt(d) + 3).toFixed(1)} ${alt(d).toFixed(2)}`); d += v; }
  return out;
}
