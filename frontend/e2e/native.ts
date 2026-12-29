import { Page } from '@playwright/test';

type Answer = Record<string, unknown> | null;
/**
 * Hace creer a la interfaz que está dentro de la APK, para probar en un navegador sus pantallas propias. Cada parte nativa es { método: respuesta }.
 * Lo que se le ordena queda en `window.orders`, y `window.tell(parte, datos)` simula un aviso de Android.
 */
export async function native(page: Page, plugins: Record<string, Record<string, Answer>>) {
  await page.addInitScript((all) => {
    const w = window as unknown as Record<string, unknown>, orders: string[] = [], heard: Record<string, ((d: unknown) => void)[]> = {}, now = structuredClone(all) as typeof all;
    Object.assign(w, {
      orders, CapacitorCustomPlatform: { name: 'android' },
      tell: (plugin: string, data: Record<string, unknown>) => { now[plugin]['get'] = data; heard[plugin]?.forEach((f) => f(data)); },
      Capacitor: {
        PluginHeaders: Object.entries({ ...all, CapacitorHttp: { request: null } }).map(([name, m]) => ({ name, methods: [...Object.keys(m).map((x) => ({ name: x, rtype: 'promise' })), { name: 'addListener', rtype: 'callback' }] })),
        nativePromise: async (plugin: string, method: string, o: { url: string; method: string; headers: Record<string, string>; data?: unknown }) => {
          // Las peticiones de la APK sí salen: hablan con el servidor de la prueba.
          if (plugin === 'CapacitorHttp') { const r = await fetch(o.url, { method: o.method, headers: o.headers, body: o.data === undefined ? undefined : JSON.stringify(o.data) }); return { status: r.status, data: await r.json() }; }
          orders.push(`${plugin}.${method}`); return structuredClone(now[plugin][method]);
        },
        nativeCallback: async (plugin: string, _m: string, _o: unknown, f: (d: unknown) => void) => { (heard[plugin] ??= []).push(f); return 'id'; },
      },
    });
  }, plugins);
}
const stopped = { running: false, elapsed: 0, allowed: true };
export const timer = { get: stopped, toggle: { ...stopped, running: true }, reset: stopped, hide: stopped, allow: stopped };
export const music = (song: Answer) => ({ get: song, toggle: null, next: null, previous: null, open: null, allow: null, details: null });
export const orders = (page: Page) => page.evaluate(() => (window as unknown as { orders: string[] }).orders.filter((o) => !o.endsWith('.get')));
export const tell = (page: Page, plugin: string, data: Answer) => page.evaluate(([p, d]) => (window as unknown as { tell: (p: unknown, d: unknown) => void }).tell(p, d), [plugin, data]);
