import { expect, test, type Browser, type Page } from '@playwright/test';
import { decodeRoute } from '@shared/src/route.js';
import { enter, serveShared } from './account';
import { errorsOf } from './helpers';
import { drawn, keepRoute, map, maps, trip } from './mapa';

const ID = 'ruta-en-la-cuenta', R = trip({ pace: [300, 330, 270], alt: (d) => 660 + 15 * Math.sin(d / 500) }), button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }), kms = (p: Page) => p.getByRole('region', { name: 'Cada kilómetro' }).getByRole('listitem');
/** Sincroniza y espera a que no quede nada. */
async function sync(p: Page) { await p.goto('/cuenta'); await button(p, 'Sincronizar ahora').click(); await expect(p.getByText('Todo está subido')).toBeVisible(); }
/** Las rutas que hay en este navegador, con las borradas. */
const rows = (p: Page) => p.evaluate(async () => { const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); }), db = await req(indexedDB.open('gym-rutas')), l = await req<any[]>(db.transaction('routes').objectStore('routes').getAll()); db.close(); return l.map((r) => ({ id: r.id as string, here: !!r.text, sent: r.sent as boolean })); });
/** Lo que guarda el servidor para la cuenta de esta página. */
const there = (p: Page) => p.evaluate(async () => { const { routes } = await (await fetch('/api/routes')).json(); return (routes as { id: string; gone: boolean }[]).map((r) => ({ id: r.id, gone: r.gone })); });
/** Otro dispositivo con la misma cuenta. */
async function other(browser: Browser, account: { user: string; password: string }) { const p = await (await browser.newContext()).newPage(); await serveShared(p); await maps(p); await enter(p, account); return p; }

test('T37-C1 · sin conexión la ruta se queda, cuenta como pendiente y sube sola una sola vez', async ({ page }) => {
  await serveShared(page); await maps(page); await enter(page); let mode = 'cut'; const puts: string[] = [];
  await page.route('**/api/routes/**', async (r) => { if (r.request().method() !== 'PUT') return r.continue(); puts.push(r.request().url()); if (mode === 'ok') return r.continue(); if (mode === 'lost') await r.fetch(); return r.abort(); });
  // Se graba fuera de esta pestaña: al volver a abrirla se ve que falta por subir.
  await keepRoute(page, ID, R); await page.goto('/cuenta'); await expect(page.getByText('Falta 1 cambio por subir. Se hará solo cuando haya conexión.')).toBeVisible(); expect(await rows(page)).toEqual([{ id: ID, here: true, sent: false }]); expect(await there(page)).toEqual([]);
  mode = 'lost'; await button(page, 'Sincronizar ahora').click(); await expect.poll(() => there(page)).toEqual([{ id: ID, gone: false }]); await expect(page.getByText('Falta 1 cambio por subir')).toBeVisible();
  // Con la red de vuelta no hay que tocar nada.
  mode = 'ok'; await page.evaluate(() => dispatchEvent(new Event('online'))); await expect(page.getByText('Todo está subido')).toBeVisible(); expect(await there(page)).toEqual([{ id: ID, gone: false }]); expect(await rows(page)).toEqual([{ id: ID, here: true, sent: true }]);
  const n = puts.length; await button(page, 'Sincronizar ahora').click(); await expect(page.getByText('Todo está subido')).toBeVisible(); await page.waitForTimeout(400); expect(puts.length).toBe(n);
});

test('T37-C3 · se ve en la web y en otro dispositivo, con su mapa', async ({ page, browser }) => {
  const errors = errorsOf(page); await serveShared(page); await maps(page); const a = await enter(page); await keepRoute(page, ID, R); await sync(page);
  const b = await other(browser, a); await b.goto('/sesiones'); await b.getByRole('link', { name: /Correr fuera/ }).click(); await b.getByRole('link', { name: 'Ver la ruta' }).click(); await expect(map(b)).toBeVisible(); await drawn(b); await expect(kms(b)).toHaveCount(3); await expect(b.getByRole('region', { name: 'Perfil' })).toBeVisible();
  const text = await b.evaluate(async (id) => (await (await fetch(`/api/routes/${id}`)).json()).text as string, ID); expect(decodeRoute(text)).toEqual(decodeRoute(await page.evaluate(async (id) => (await (await fetch(`/api/routes/${id}`)).json()).text as string, ID)));
  // Si la sesión llega antes que su ruta, lo dice y sale sola en cuanto baja.
  await keepRoute(page, 'segunda', R); await b.route('**/api/routes/segunda', (r) => r.abort()); await sync(page); await b.goto('/ruta/segunda'); await expect(b.getByText('Esta ruta aún no ha llegado a este dispositivo.')).toBeVisible(); await b.unroute('**/api/routes/segunda'); await b.evaluate(() => dispatchEvent(new Event('online'))); await expect(kms(b)).toHaveCount(3); await b.context().close(); expect(errors).toEqual([]);
});

test('T37-C4 · borrar la ruta o la sesión la borra también del servidor y de los demás dispositivos', async ({ page, browser }) => {
  await page.clock.install(); await serveShared(page); await maps(page); const a = await enter(page); await keepRoute(page, ID, R); await keepRoute(page, 'de-la-sesion', R, { start: Date.now() - 90_000_000 }); await sync(page); const b = await other(browser, a); await expect.poll(async () => (await rows(b)).map((r) => r.here)).toEqual([true, true]);
  await page.goto(`/ruta/${ID}`); await button(page, 'Borrar la ruta').click(); await expect(page.getByText('Ruta borrada')).toBeVisible(); await expect.poll(() => there(page)).toContainEqual({ id: ID, gone: true });
  await page.goto('/hecha/de-la-sesion-s'); await button(page, 'Borrar sesión').click(); await expect(button(page, 'Deshacer')).toBeVisible(); await page.clock.runFor(70_000); await expect.poll(() => there(page)).toContainEqual({ id: 'de-la-sesion', gone: true });
  await sync(b); await expect.poll(async () => (await rows(b)).map((r) => r.here)).toEqual([false, false]); await b.goto(`/hecha/${ID}-s`); await expect(b.getByText(/3 km · 15:00/)).toBeVisible(); await expect(b.getByRole('link', { name: 'Ver la ruta' })).toHaveCount(0); await b.context().close();
});

test('T37-C4 · al cerrar la sesión de la cuenta no queda ninguna ruta en el dispositivo, y al volver a entrar vuelven', async ({ page }) => {
  await serveShared(page); await maps(page); const a = await enter(page); await keepRoute(page, ID, R); await sync(page); page.on('dialog', (d) => d.accept()); await button(page, 'Cerrar sesión y borrar los datos de aquí').click(); await expect(page.getByLabel('Usuario')).toBeVisible(); await page.goto('/ajustes'); expect(await rows(page)).toEqual([]);
  await enter(page, a); await expect.poll(() => rows(page)).toEqual([{ id: ID, here: true, sent: true }]); await page.goto(`/ruta/${ID}`); await expect(kms(page)).toHaveCount(3);
});

test('T37-C7 · si el servidor aún no guarda rutas, lo demás sincroniza y la ruta espera sin perderse ni molestar', async ({ page }) => {
  const errors = errorsOf(page); await serveShared(page); await maps(page); await enter(page); let old = true; const asked: string[] = [];
  // Como contestaba el servidor antes de esto: sin decir nada de las rutas, y sin saber lo que son.
  await page.route('**/api/sync', async (r) => { if (!old) return r.continue(); const a = await r.fetch(), { routes: _, ...body } = await a.json(); return r.fulfill({ response: a, json: body }); });
  await page.route('**/api/routes**', (r) => { asked.push(r.request().url()); return old ? r.fulfill({ status: 404, json: { error: 'No existe' } }) : r.continue(); }); await page.route('**/api/routes/**', (r) => { asked.push(r.request().url()); return old ? r.fulfill({ status: 404, json: { error: 'No existe' } }) : r.continue(); });
  await page.goto('/ajustes'); // lo que estuviera sincronizando al entrar aún hablaba con el de ahora
  await keepRoute(page, ID, R); await page.goto('/cuenta'); await expect(page.getByText('Falta 1 cambio por subir')).toBeVisible(); await button(page, 'Sincronizar ahora').click(); await page.waitForTimeout(600); expect(asked).toEqual([]); await expect(page.getByText('Se hará solo cuando haya conexión')).toHaveCount(0); expect(await rows(page)).toEqual([{ id: ID, here: true, sent: false }]);
  await page.goto('/'); await expect(page.locator('sync-badge button')).toHaveCount(0); await page.goto(`/ruta/${ID}`); await expect(kms(page)).toHaveCount(3); await drawn(page); old = false; await sync(page); expect(await there(page)).toEqual([{ id: ID, gone: false }]); expect(errors).toEqual([]);
});
