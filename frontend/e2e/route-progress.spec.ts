import { expect, test, type Page } from '@playwright/test';
import { encodeRoute, summary } from '@shared/src/route.js';
import { run, serveShared } from './account';
import { a11y, errorsOf, fits, shot } from './helpers';
import { keepRoute, maps, trip } from './mapa';

const DAY = 86_400_000, button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
/** Ocho kilómetros con cinco rápidos en medio: 24:10 los cinco, y 5:16 de media. */
const LONG = trip({ pace: [360, 360, 290, 290, 290, 290, 290, 360] }), EVEN = trip({ pace: [330, 330, 330, 330, 330, 330] });
/** Lo que pone en una de las mejores marcas. */
const best = (p: Page, name: string) => p.getByRole('region', { name: 'Mejores marcas' }).locator('dl div').filter({ has: p.locator('dt', { hasText: new RegExp(`^${name}$`) }) }).locator('dd');

test('T38-C1 · el mejor tiempo sale del tramo más rápido de la ruta, y dice de qué salida', async ({ page }, info) => {
  const errors = errorsOf(page); await maps(page); await page.goto('/ajustes'); await keepRoute(page, 'larga', LONG, { start: Date.now() - 5 * DAY }); await keepRoute(page, 'pareja', EVEN, { start: Date.now() - 2 * DAY }); await page.goto('/progreso/c-running-outdoor');
  await expect(best(page, '5 km')).toHaveText(/^24:10el mejor tramo de 8 km · /); await expect(best(page, '1 km')).toHaveText(/^4:50el mejor tramo de 8 km/); await expect(page.getByText('Si grabaste la ruta, es el de su tramo más rápido.')).toBeVisible(); await a11y(page, 'progreso con rutas'); await shot(page, info, '220-progreso-rutas'); expect(errors).toEqual([]);
});

test('T38-C3 · una meta de 5 km se cumple con un tramo de una salida más larga, también en una distancia suelta', async ({ page }) => {
  await maps(page); await page.goto('/ajustes'); await keepRoute(page, 'pareja', EVEN, { start: Date.now() - 6 * DAY }); await serveShared(page); const goal = (dist: number, secs: number) => ({ do: 'create' as const, entity: 'goal', fields: { type: 'mark', exercise: 'c-running-outdoor', dist, secs, from: Date.now() - 7 * DAY } }); await run(page, [goal(5000, 1500), goal(3500, 1020), goal(5000, 1440)]);
  await page.goto('/progreso'); await expect(page.getByRole('button', { name: /5 km en 25:00/ })).toBeVisible(); await expect(page.getByText(/^Anteriores/)).toHaveCount(0);
  // 3,5 km no viene en el resumen de la ruta: se averigua leyéndola. 24:00 en 5 km se queda a diez segundos.
  await keepRoute(page, 'larga', LONG); await page.goto('/ruta/larga'); const met = page.getByRole('region', { name: '¡Metas conseguidas!' }); await expect(met.getByRole('listitem')).toHaveCount(2); for (const text of ['5 km en 25:00', '3,5 km en 17:00']) await expect(met).toContainText(text); await page.goto('/progreso'); await expect(page.getByText('Anteriores (2)')).toBeVisible(); await expect(page.getByRole('button', { name: /5 km en 24:00/ })).toBeVisible();
});

test('T38-C4 · cada salida se reconoce en la lista por su dibujo, y cien salen en menos de un segundo sin pedir mapas', async ({ page }, info) => {
  const net = await maps(page); await page.goto('/ajustes'); await serveShared(page); const list = Array.from({ length: 100 }, (_, i) => { const r = trip({ pace: Array.from({ length: 5 + (i % 6) }, (_, k) => 300 + ((i * 7 + k * 13) % 60)), metres: 4200 + (i % 9) * 610 }); return { id: `salida-${i}`, text: encodeRoute(r), start: Date.now() - (i + 1) * DAY, ...summary(r) }; });
  await page.evaluate(async (l) => { const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); }), db = await req(indexedDB.open('gym-rutas')), s = db.transaction('routes', 'readwrite').objectStore('routes'); for (const { id, text } of l) s.put({ id, text, sent: true, at: 1 }); await req(s.count()); db.close(); }, list);
  await run(page, list.flatMap(({ id, start, secs, dist }) => [{ do: 'set' as const, entity: 'session', id: `${id}-s`, fields: { name: 'Correr fuera', start, end: start + secs * 1000 } }, { do: 'set' as const, entity: 'item', id: `${id}-i`, fields: { session: `${id}-s`, exercise: 'c-running-outdoor', order: 0, plan: `d${dist}t${secs}` } }, { do: 'set' as const, entity: 'set', id, fields: { item: `${id}-i`, slot: 0, at: start, legs: `d${dist}t${secs}` } }]));
  await run(page, [{ do: 'create', entity: 'session', fields: { name: 'Sin ruta', start: Date.now() - 1000, end: Date.now() } }]);
  // La primera vez se averigua lo que se sabe de cada una. A partir de ahí ya está.
  await page.goto('/progreso'); await expect(page.getByRole('link', { name: 'Sesiones hechas' })).toBeVisible(); net.asked.length = 0; const link = page.getByRole('link', { name: 'Sesiones hechas' });
  const took = await link.evaluate((a) => new Promise<number>((ok) => { const from = performance.now(), look = () => (document.querySelectorAll('page-sessions li svg path[d^=M]').length >= 100 ? requestAnimationFrame(() => ok(performance.now() - from)) : requestAnimationFrame(look)); (a as HTMLElement).click(); look(); })); expect(took).toBeLessThan(1000); expect(net.asked).toEqual([]);
  const rows = page.locator('page-sessions li a'); await expect(rows).toHaveCount(101); await expect(rows.first()).toHaveAccessibleName(/^Sin ruta/); await expect(rows.first().locator('svg')).toHaveCount(0); await expect(rows.nth(1)).toHaveAccessibleName(/^Correr fuera .* · \d,\d+ km · \d\d:\d\d ?\. Con ruta$/); expect(new Set(await page.locator('page-sessions li svg path').evaluateAll((l) => l.map((p) => p.getAttribute('d')))).size, 'cada una con el suyo').toBeGreaterThan(8);
  await a11y(page, 'sesiones con ruta'); await fits(page, 'sesiones con ruta'); await shot(page, info, '221-sesiones-ruta');
});

test('T38-C5 · corregir o borrar una ruta cambia todo lo que sale de ella, y deshacerlo lo devuelve', async ({ page }) => {
  await maps(page); await page.goto('/ajustes'); await keepRoute(page, 'larga', LONG, { start: Date.now() - 2 * DAY }); await serveShared(page); await run(page, [{ do: 'create', entity: 'goal', fields: { type: 'mark', exercise: 'c-running-outdoor', dist: 5000, secs: 1500, from: Date.now() - 7 * DAY } }]);
  const see = async (time: string, met: boolean) => { await page.goto('/progreso/c-running-outdoor'); await expect(best(page, '5 km')).toHaveText(new RegExp(`^${time}`)); await page.goto('/progreso'); await expect(page.getByText('Anteriores (1)')).toHaveCount(met ? 1 : 0); await page.goto('/sesiones'); };
  await see('24:10', true); await expect(page.locator('page-sessions li svg')).toHaveCount(1);
  await page.goto('/ruta/larga'); await button(page, 'Borrar la ruta').click(); await expect(page.getByText('Ruta borrada')).toBeVisible(); await page.getByRole('link', { name: 'Volver' }).first().click(); await see('26:21', false); await expect(page.locator('page-sessions li svg')).toHaveCount(0);
  // Otra vez con ella, pero con el tiempo corregido a mano: manda lo escrito.
  await keepRoute(page, 'larga', LONG, { start: Date.now() - 2 * DAY }); await page.goto('/ajustes'); await see('24:10', true); await run(page, [{ do: 'edit', id: 'larga', changes: { legs: 'd8000t2500' } }]); await see('26:03', false); await expect(page.locator('page-sessions li svg')).toHaveCount(1);
});
