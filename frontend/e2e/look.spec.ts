import { expect, Page, test } from '@playwright/test';
import { THEMES } from '@shared/src/themes.js';
import { enter, synced } from './account';
import { a11y, bigText, errorsOf, fits, shot, uncut, worst } from './helpers';
import { music, native, timer } from './native';

const theme = (p: Page) => expect.poll(() => p.evaluate(() => document.documentElement.dataset['theme']));
/** Todas las pantallas. Una nueva se añade aquí y ya pasa las mismas comprobaciones. */
const SCREENS: [string, string][] = [['sesion', '/'], ['preparar', '/preparar'], ['preparar-una', '/preparar/borrador?nueva=1'], ['grupo', '/grupo/borrador?nuevo=1'], ['ejercicios', '/ejercicios'], ['progreso', '/progreso'], ['ejercicio', '/progreso/c-barbell-squat'], ['analisis', '/analisis'], ['ajustes', '/ajustes'], ['cuenta', '/cuenta']];

test('T07-C1 · el tema elegido se mantiene al cerrar y llega a los demás dispositivos', async ({ page, browser }, info) => {
  const errors = errorsOf(page), account = await enter(page), other = await (await browser.newContext({ colorScheme: 'light' })).newPage(); await enter(other, account); await theme(other).toBe('menta');
  await page.goto('/ajustes'); await expect(page.getByRole('radio', { name: 'Automático' })).toBeChecked(); await page.getByRole('radio', { name: 'Ciruela' }).check(); await theme(page).toBe('ciruela'); await shot(page, info, '40-ajustes');
  await page.reload(); await theme(page).toBe('ciruela'); await expect(page.getByRole('radio', { name: 'Ciruela' })).toBeChecked(); await synced(page);
  await other.goto('/ajustes'); await theme(other).toBe('ciruela'); await expect(other.getByRole('radio', { name: 'Ciruela' })).toBeChecked(); expect(errors).toEqual([]); await other.context().close();
});

test('T07-C2 · «Automático» sigue el modo claro u oscuro del móvil con la app abierta', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' }); await page.goto('/ajustes'); await theme(page).toBe('menta'); await page.emulateMedia({ colorScheme: 'dark' }); await theme(page).toBe('noche'); await page.emulateMedia({ colorScheme: 'light' }); await theme(page).toBe('menta');
  await page.getByRole('radio', { name: 'Bosque' }).check(); await theme(page).toBe('bosque'); await page.emulateMedia({ colorScheme: 'dark' }); await page.emulateMedia({ colorScheme: 'light' }); await theme(page).toBe('bosque');
  await page.getByRole('radio', { name: 'Automático' }).check(); await theme(page).toBe('menta');
});

test('T07-C4 · el nombre del ejercicio se lee con una foto blanca detrás, también con el texto al doble', async ({ page }, info) => {
  await enter(page); const white = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d')!; g.fillStyle = 'white'; g.fillRect(0, 0, 600, 400); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
  await page.route('**/api/photos/c-*', (r) => r.fulfill({ contentType: 'image/jpeg', body: white })); await page.goto('/ejercicios'); const pills = page.locator('exercise-pill'); await expect(pills.nth(5).locator('img')).toBeVisible(); await shot(page, info, '41-foto-blanca');
  // Los nombres más largos son los que más se acercan a la foto.
  const long = await pills.evaluateAll((l) => l.map((e, i) => [i, e.querySelector('b')!.textContent!.length]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i]) => i));
  for (const big of [false, true]) { if (big) await bigText(page); for (const i of long) { const p = pills.nth(i); await p.evaluate((e) => e.scrollIntoView({ block: 'center' })); await expect(p.locator('img')).toBeVisible(); for (const part of ['b', 'small']) expect(await worst(page, p.locator(part)), `${await p.locator(part).textContent()}${big ? ', al doble' : ''}`).toBeGreaterThanOrEqual(4.5); } }
});

for (const [name, path] of SCREENS) test(`T07-C5 · ${name}: accesible, con botones de 44 px y sin cortes con el texto al doble`, async ({ page }, info) => {
  const errors = errorsOf(page);
  for (const scheme of ['light', 'dark'] as const) { await page.emulateMedia({ colorScheme: scheme }); await page.goto(path); await expect(page.locator('main')).toBeVisible(); await shot(page, info, `42-${name}-${scheme === 'light' ? 'claro' : 'oscuro'}`); await uncut(page, name); }
  await bigText(page); await fits(page, `${name} al doble`); await uncut(page, `${name} al doble`); await page.screenshot({ path: `test-results/shots/43-${name}-doble-${info.project.name}.png` }); expect(errors).toEqual([]);
});

for (const t of THEMES) test(`el tema ${t.name} en marcha`, async ({ page }, info) => {
  await page.goto('/ajustes'); await page.getByRole('radio', { name: t.name }).check(); await theme(page).toBe(t.id); await page.getByRole('link', { name: 'Sesión' }).click(); await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); await a11y(page, t.id); await page.screenshot({ path: `test-results/shots/44-${t.id}-${info.project.name}.png` });
  expect(await page.locator('meta[name=theme-color]').getAttribute('content')).toBe(t.art[2]);
});

test('en la APK, los iconos de la barra de estado contrastan con lo que tienen debajo', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' }); await native(page, { Timer: timer, Music: music({ allowed: true, title: '', artist: '', cover: '', playing: false }), SystemBars: { setStyle: null } }); await page.addInitScript(() => { const w = window as any, f = w.Capacitor.nativePromise; w.bars = {}; w.Capacitor.nativePromise = (p: string, m: string, o: any) => { if (p === 'SystemBars') w.bars[o.bar] = o.style; return f(p, m, o); }; });
  const bars = () => expect.poll(() => page.evaluate(() => (window as any).bars)); await page.goto('/ajustes'); await bars().toEqual({ StatusBar: 'DARK', NavigationBar: 'DARK' }); await page.getByRole('radio', { name: 'Menta' }).check(); await bars().toEqual({ StatusBar: 'LIGHT', NavigationBar: 'LIGHT' });
});

test('«Volver» lleva a donde se estaba', async ({ page }) => {
  await enter(page); await page.route('**/api/sync', (r) => r.fulfill({ status: 500, json: {} })); await page.goto('/'); await page.locator('sync-badge button').click(); await expect(page.getByRole('heading', { name: 'Cuenta' })).toBeVisible(); await page.getByRole('link', { name: 'Volver' }).click(); await expect(page.getByRole('timer')).toBeVisible();
  await page.goto('/cuenta'); await page.getByRole('link', { name: 'Volver' }).click(); await expect(page.getByRole('heading', { name: 'Ajustes' })).toBeVisible();
});
