import { expect, test, type Page } from '@playwright/test';
import { mapColors, MAPS, toneColor, zoneTiles } from '@shared/src/map.js';
import { THEMES } from '@shared/src/themes.js';
import { enter } from './account';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { AERIAL, count, drawn, HEIGHTS, keepRoute, lap, looking, map, maps, rgb, STREET } from './mapa';
import { native } from './native';

const ROUTE = lap(), view = (p: Page, name: string) => map(p).getByRole('button', { name, exact: true });
/** Una ruta guardada, abierta en su pantalla. */
async function open(page: Page, r = ROUTE) { await page.goto('/ajustes'); await keepRoute(page, 'ruta-de-prueba', r); await page.goto('/ruta/ruta-de-prueba'); await expect(map(page)).toBeVisible(); }
const theme = (p: Page) => p.evaluate(() => document.documentElement.dataset['theme']!);
/** Una ruta pareja se ve toda del color de en medio, con cualquier tema. */
const TONE = toneColor(0.5);
/** Si se ve la ruta: hay bastantes puntos de su color. */
const seesRoute = (page: Page) => expect.poll(async () => (await count(page, rgb(TONE))).n, { message: 'se ve la ruta' }).toBeGreaterThan(400);

test('T34-C1 · calle, aérea y 3D se cambian de un toque y se recuerdan', async ({ page }, info) => {
  const errors = errorsOf(page); await maps(page); await open(page); await drawn(page); const c = mapColors(THEMES.find((t) => t.id === 'menta')!);
  await expect(view(page, 'Calle')).toHaveAttribute('aria-pressed', 'true'); await seesRoute(page); expect((await count(page, rgb(c.park), 12)).n, 'el parque').toBeGreaterThan(2000); expect((await looking(page)).pitch).toBe(0); await shot(page, info, '80-mapa-calle');
  await view(page, 'Vista 3D').click(); await expect.poll(async () => (await looking(page)).pitch).toBe(56); await drawn(page); await seesRoute(page); await shot(page, info, '81-mapa-calle-3d');
  await view(page, 'Aérea').click(); await drawn(page); await seesRoute(page); expect((await looking(page)).pitch).toBe(56); expect((await count(page, [70, 88, 62], 12)).n, 'la foto').toBeGreaterThan(20_000);
  await page.reload(); await drawn(page); await expect(view(page, 'Aérea')).toHaveAttribute('aria-pressed', 'true'); await expect(view(page, 'Vista 3D')).toHaveAttribute('aria-pressed', 'true'); expect((await looking(page)).pitch).toBe(56);
  await view(page, 'Vista 3D').click(); await expect.poll(async () => (await looking(page)).pitch).toBe(0); await drawn(page); await shot(page, info, '82-mapa-aerea'); await page.reload(); await drawn(page); await expect(view(page, 'Vista 3D')).toHaveAttribute('aria-pressed', 'false'); expect(errors).toEqual([]);
});

test('T34-C2 · el mapa cambia con el tema y la ruta se distingue en los seis', async ({ page }, info) => {
  await maps(page); await open(page);
  for (const t of THEMES) {
    await page.evaluate((id) => localStorage.setItem('gym.tema', id), t.id); await page.reload(); await drawn(page); expect(await theme(page)).toBe(t.id); const c = mapColors(t);
    await seesRoute(page); for (const k of ['park', 'water', 'building', 'major'] as const) expect((await count(page, rgb(c[k]), 14)).n, `${t.id}: ${k}`).toBeGreaterThan(150); await page.screenshot({ path: `test-results/shots/83-mapa-${t.id}-${info.project.name}.png` });
  }
  // Con el mapa abierto, si el móvil pasa a oscuro el mapa también.
  await page.evaluate(() => localStorage.removeItem('gym.tema')); await page.emulateMedia({ colorScheme: 'light' }); await page.reload(); await drawn(page); await seesRoute(page); await page.emulateMedia({ colorScheme: 'dark' }); await seesRoute(page); await expect.poll(async () => (await count(page, rgb(mapColors(THEMES.find((t) => t.id === 'noche')!).land), 14)).n).toBeGreaterThan(2000);
});

test('T34-C3 · el mapa se carga solo al entrar en él', async ({ page }) => {
  const net = await maps(page), files: { url: string; size: number }[] = []; page.on('response', async (r) => { if (/\.(m?js)$/.test(new URL(r.url()).pathname)) files.push({ url: r.url(), size: (await r.body().catch(() => Buffer.alloc(0))).length }); });
  await page.goto('/'); await expect(page.getByRole('button', { name: 'Empezar una sesión vacía' })).toBeVisible(); for (const to of ['/ajustes', '/progreso', '/preparar']) { await page.goto(to); await expect(page.locator('h1')).toBeVisible(); }
  await page.waitForLoadState('networkidle'); expect(net.asked).toEqual([]); expect(files.filter((f) => f.url.includes('/mapa/') || f.size > 900_000)).toEqual([]); const before = files.length; expect(before).toBeGreaterThan(0);
  await page.goto('/mapas'); await drawn(page); expect(files.slice(before).some((f) => f.size > 900_000), 'ahora sí').toBe(true); expect(net.asked.length).toBeGreaterThan(0);
});

test('T34-C4 · sin cobertura se ve la ruta, y el mapa vuelve al volver la red', async ({ page }) => {
  const errors = errorsOf(page), net = await maps(page); net.on = false; await open(page); await drawn(page); const c = mapColors(THEMES[0]); await seesRoute(page); await expect(page.getByText('Sin conexión: falta parte del mapa')).toBeVisible(); expect((await count(page, rgb(c.park), 12)).n).toBe(0);
  await view(page, 'Aérea').click(); await drawn(page); await seesRoute(page); await view(page, 'Calle').click();
  net.on = true; await page.evaluate(() => dispatchEvent(new Event('online'))); await expect.poll(async () => (await count(page, rgb(c.park), 12)).n).toBeGreaterThan(2000); await expect(page.getByText('Sin conexión: falta parte del mapa')).toHaveCount(0);
  // Se corta a mitad: lo que ya estaba dibujado sigue.
  net.on = false; await map(page).locator('canvas').focus(); await page.keyboard.press('Equal'); await page.keyboard.press('ArrowRight'); await drawn(page); await seesRoute(page); expect(errors).toEqual([]);
});

test('T34-C5 · guarda una zona, se ve sin red, y se puede cancelar y borrar', async ({ page }, info) => {
  const errors = errorsOf(page), net = await maps(page); await page.addInitScript(() => localStorage.getItem('gym.mapa.sitio') ?? localStorage.setItem('gym.mapa.sitio', JSON.stringify({ lat: 40.4153, lon: -3.6835, zoom: 14 }))); await page.goto('/mapas'); await drawn(page);
  const save = page.getByRole('button', { name: 'Guardar 5 km a la redonda' }), bar = page.getByRole('progressbar'), kept = () => page.evaluate(async () => { const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); }), db = await req(indexedDB.open('gym-mapas')), n = await req(db.transaction('tiles').objectStore('tiles').count()); db.close(); return n; });
  // Se cancela a mitad: no queda nada.
  net.slow = 150; let most = 0; const now = new Set<unknown>(); page.on('request', (r) => { if (r.url().startsWith(STREET)) { now.add(r); most = Math.max(most, now.size); } }); for (const e of ['requestfinished', 'requestfailed'] as const) page.on(e, (r) => { now.delete(r); });
  await save.click(); await expect(bar).toBeVisible(); await expect.poll(() => bar.getAttribute('value').then(Number)).toBeGreaterThan(8); await shot(page, info, '84-guardando-mapa'); await page.getByRole('button', { name: 'Cancelar' }).click(); await expect(save).toBeVisible(); await expect.poll(kept).toBe(0); await expect(page.getByRole('heading', { name: 'Guardados' })).toHaveCount(0); expect(most).toBeLessThanOrEqual(4);
  // Sin red lo dice, y tampoco deja nada a medias.
  net.slow = 0; net.on = false; await save.click(); await expect(page.getByText('No se ha podido guardar el mapa')).toBeVisible({ timeout: 15_000 }); expect(await kept()).toBe(0); net.on = true;
  await save.click(); await expect(page.getByText('Barrio Inventado')).toBeVisible({ timeout: 20_000 }); await expect(page.getByText(/Calle, 5 km a la redonda\. \d+ MB/)).toBeVisible(); const all = zoneTiles('street', { lat: 40.4153, lon: -3.6835 }); expect(await kept()).toBe(all.length); await shot(page, info, '85-mapas');
  // Sin red: dentro de la zona hay mapa.
  net.on = false; await keepRoute(page, 'ruta-de-prueba', ROUTE); await page.goto('/ruta/ruta-de-prueba'); await drawn(page); expect((await count(page, rgb(mapColors(THEMES[0]).park), 12)).n).toBeGreaterThan(2000); await expect(page.getByText('Sin conexión: falta parte del mapa')).toHaveCount(0);
  // Otra zona pegada comparte piezas: al borrar una, la otra sigue entera.
  net.on = true; await page.goto('/mapas'); await page.getByRole('button', { name: /^Barrio Inventado/ }).click(); await drawn(page); const was = (await looking(page)).lon; await map(page).locator('canvas').focus(); await expect(async () => { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(350); expect((await looking(page)).lon).toBeGreaterThan(was + 0.022); }).toPass({ intervals: [0] }); await drawn(page); await save.click(); const trash = page.getByRole('button', { name: /^Borrar el mapa de/ }); await expect(trash).toHaveCount(2, { timeout: 20_000 });
  const both = await kept(); expect(both).toBeGreaterThan(all.length); expect(both).toBeLessThan(2 * all.length); await trash.first().click(); await expect(trash).toHaveCount(1); expect(await kept()).toBe(all.length); await trash.first().click(); await expect(trash).toHaveCount(0); expect(await kept()).toBe(0); expect(errors).toEqual([]);
});

test('T34-C6 · solo se habla con los servicios de mapas, y sin decirles nada', async ({ page }) => {
  const net = await maps(page); await enter(page); await open(page); await drawn(page); await view(page, 'Vista 3D').click(); await drawn(page); await view(page, 'Aérea').click(); await drawn(page); await page.goto('/mapas'); await drawn(page); await page.getByRole('button', { name: 'Guardar 3 km a la redonda' }).click(); await expect(page.getByRole('button', { name: /^Borrar el mapa de/ })).toBeVisible({ timeout: 40_000 });
  expect(net.asked.length).toBeGreaterThan(100); const ok = [new RegExp(`^${STREET}/planet(/20990101_000000_pt/\\d+/\\d+/\\d+\\.pbf)?$`), new RegExp(`^${AERIAL}/wmts/pnoa-ma\\?[\\w=&.%:-]+&TileMatrix=\\d+&TileCol=\\d+&TileRow=\\d+$`), new RegExp(`^${HEIGHTS}/elevation-tiles-prod/terrarium/\\d+/\\d+/\\d+\\.png$`)];
  for (const r of net.asked) { expect(ok.some((x) => x.test(r.url())), r.url()).toBe(true); expect(r.method()).toBe('GET'); expect(r.postData()).toBeNull(); const h = await r.allHeaders(); for (const k of ['cookie', 'authorization', 'referer']) expect(h[k], `${k} en ${r.url()}`).toBeUndefined(); }
});

test('T34-C6 · en la app, al guardar una zona se dice qué aplicación es y nada más', async ({ page }) => {
  await maps(page); await native(page, { Timer: { get: { running: false, elapsed: 0, allowed: true } } }); await page.goto('/mapas'); await drawn(page); await page.evaluate(() => { const w = window as unknown as { sent: unknown[]; Capacitor: { nativePromise: (...a: unknown[]) => Promise<unknown> } }, was = w.Capacitor.nativePromise; w.sent = []; w.Capacitor.nativePromise = (p, m, o) => { if (p === 'CapacitorHttp') { w.sent.push(o); return Promise.resolve({ status: 200, data: '' }); } return was(p, m, o); }; });
  await page.getByRole('button', { name: 'Guardar 5 km a la redonda' }).click(); await expect(page.getByRole('button', { name: /^Borrar el mapa de/ })).toBeVisible({ timeout: 20_000 }); const sent = await page.evaluate(() => (window as unknown as { sent: { url: string; headers: Record<string, string> }[] }).sent); expect(sent.length).toBeGreaterThan(20); for (const s of sent) { expect(s.headers).toEqual({ 'User-Agent': 'Ogagym' }); expect(s.url.startsWith(`${STREET}/planet`)).toBe(true); }
});

test('T34-C7 · siempre se ve quién hace el mapa', async ({ page }) => {
  await maps(page); for (const to of ['/ruta/ruta-de-prueba', '/mapas']) { await open(page); await page.goto(to); await drawn(page); for (const [name, base] of [['Calle', 'street'], ['Aérea', 'aerial']] as const) { await view(page, name).click(); const l = map(page).getByRole('link', { name: MAPS[base].credit }); await expect(l).toBeInViewport({ ratio: 0.98 }); await expect(l).toHaveAttribute('href', MAPS[base].link); } await view(page, 'Calle').click(); }
});

test('T34-C8 · si no se puede dibujar un mapa, sale la ruta sola', async ({ page }, info) => {
  const errors = errorsOf(page); await maps(page); await page.addInitScript(() => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) ? null : (was as (...x: unknown[]) => unknown).call(this, k, ...a); } as never; });
  await open(page); await expect(page.getByText('Este móvil no puede dibujar el mapa')).toBeVisible(); await expect(page.getByRole('img', { name: 'Mapa de la ruta' })).toBeVisible(); await seesRoute(page); await shot(page, info, '86-sin-mapa');
  // El aviso no queda debajo de la leyenda.
  const [note, key] = await Promise.all(['.note', '.key'].map((x) => page.locator(x).boundingBox())); expect(note!.y + note!.height).toBeLessThanOrEqual(key!.y);
  // Un kilómetro se señala también aquí.
  const part = page.locator('route-shape .pick'); await expect(part).toHaveCount(0); await page.locator('km-list li button').first().click(); await expect(part).toHaveCount(1); expect(errors).toEqual([]);
});
test('T34-C8 · si la parte que dibuja el mapa no llega, también sale la ruta', async ({ page }) => {
  await maps(page); await open(page); await drawn(page); await page.route(/\/mapa\/|chunk-.*\.js/, async (r) => { const b = await (await r.fetch()).text(); return b.includes('This_map_requires_WebGL') ? r.abort() : r.fulfill({ contentType: 'text/javascript', body: b }); }); await page.reload(); await expect(page.getByText('Este móvil no puede dibujar el mapa')).toBeVisible(); await seesRoute(page);
});

test('T34-C9 · se arrastra, se acerca y se maneja con teclado, y se vuelve de un toque', async ({ page, browserName }, info) => {
  await maps(page); await open(page); await drawn(page); const at = await looking(page), box = (await map(page).boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2, back = view(page, 'Ver la ruta entera'); await expect(back).toHaveCount(0);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 90, y + 40, { steps: 6 }); await page.mouse.up(); await expect.poll(async () => (await looking(page)).lon).toBeLessThan(at.lon - 0.0005); await expect(back).toBeVisible(); await a11y(page, 'mapa movido'); await back.click(); await expect.poll(async () => Math.abs((await looking(page)).lon - at.lon)).toBeLessThan(1e-4); await expect(back).toHaveCount(0);
  const canvas = map(page).locator('canvas'); await canvas.focus(); await page.keyboard.press('ArrowUp'); await expect.poll(async () => (await looking(page)).lat).toBeGreaterThan(at.lat + 0.0002); await page.keyboard.press('Equal'); await expect.poll(async () => (await looking(page)).zoom).toBeGreaterThan(at.zoom + 0.5); await back.click(); await expect.poll(async () => (await looking(page)).zoom).toBeCloseTo(at.zoom, 1); await expect(canvas).toHaveAccessibleName('Mapa de la ruta');
  if (browserName === 'chromium' && info.project.use.hasTouch) {
    const cdp = await page.context().newCDPSession(page), touch = (type: string, d: number) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: type === 'touchEnd' ? [] : [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }] });
    await touch('touchStart', 40); for (let d = 45; d <= 120; d += 15) await touch('touchMove', d); await touch('touchEnd', 0); await expect.poll(async () => (await looking(page)).zoom).toBeGreaterThan(at.zoom + 0.5); await expect(back).toBeVisible();
  }
  for (const [w, h] of [[320, 568], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await fits(page, `${w}x${h}`); await a11y(page, `mapa a ${w}x${h}`); }
  // La pantalla de los mapas guardados, con la letra al doble. No está en `look.spec.ts` porque ahí no se imitan los servicios de mapas.
  await page.setViewportSize({ width: 360, height: 740 }); for (const scheme of ['light', 'dark'] as const) { await page.emulateMedia({ colorScheme: scheme }); await page.goto('/mapas'); await drawn(page); await a11y(page, `mapas ${scheme}`); } await bigText(page); await fits(page, 'mapas al doble'); await uncut(page, 'mapas al doble');
});
