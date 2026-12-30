import fs from 'node:fs';
import { expect, Page, test } from '@playwright/test';
import { login, newAccount, run, serveShared, session, synced } from './account';
import { errorsOf, shot } from './helpers';
import { music, native, timer } from './native';
import { begin, card, DAY } from './session';

const FILE = 'dist/frontend/browser/sw.js', notice = (page: Page) => page.getByRole('region', { name: 'Hay una versión nueva' });
const cached = (page: Page) => page.evaluate(() => caches.keys());
/** Espera a que la aplicación esté guardada entera y sea el trabajador quien contesta. */
const installed = (page: Page) => page.evaluate(() => navigator.serviceWorker.ready.then(() => new Promise<void>((ok) => { if (navigator.serviceWorker.controller) ok(); else navigator.serviceWorker.addEventListener('controllerchange', () => ok()); })));
/** El servidor publica otra versión y el navegador la encuentra. */
async function publish(page: Page, name: string) { fs.writeFileSync(FILE, fs.readFileSync(FILE, 'utf8').replace(/VERSION = '[\w-]+'/, `VERSION = '${name}'`)); await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); }); await expect.poll(() => cached(page)).toContain(`gym-${name}`); }

// Cambian el mismo sw.js: van seguidas, nunca a la vez, y solo en un navegador.
test.describe('la web instalada', () => {
  test.describe.configure({ mode: 'default' }); test.use({ serviceWorkers: 'allow' });
  let old = ''; test.beforeEach(({}, info) => { test.skip(info.project.name !== 'pc', 'los otros navegadores usan los mismos ficheros'); old = fs.readFileSync(FILE, 'utf8'); }); test.afterEach(() => { if (old) fs.writeFileSync(FILE, old); });

  test('T12-C1 · la web instalada se abre sin conexión, y lo que se apunta sigue ahí', async ({ page, context }) => {
    const errors = errorsOf(page); await page.goto('/'); await begin(page, DAY); await installed(page); await page.unrouteAll(); await context.setOffline(true); await page.reload();
    await expect(page.locator('session-card')).toHaveCount(8); await page.getByRole('button', { name: '+1 serie de Press de banca' }).click(); await expect(card(page, 'Press de banca')).toContainText('3 de 4');
    await page.close(); const again = await context.newPage(); for (const [url, text] of [['/ajustes', 'Ajustes'], ['/ejercicios', 'Ejercicios'], ['/', 'Empuje']]) { await again.goto(url); await expect(again.getByRole('heading', { name: text, exact: true })).toBeAttached(); }
    await expect(card(again, 'Press de banca')).toContainText('3 de 4'); expect(errors).toEqual([]);
  });

  test('T12-C3 · la web avisa de la versión nueva, pero nunca con una sesión en marcha', async ({ page }, info) => {
    await page.goto('/'); await begin(page, DAY); await installed(page); let loads = 0; page.on('load', () => loads++); await publish(page, 'nueva');
    await page.waitForTimeout(500); await expect(notice(page)).toHaveCount(0); await page.getByRole('link', { name: 'Ajustes' }).click(); await expect(page.getByRole('radio', { name: 'Coral' })).toBeAttached(); await expect(notice(page)).toHaveCount(0); expect(loads).toBe(0);
    await page.getByRole('link', { name: 'Sesión' }).click(); await page.getByRole('button', { name: 'Terminar sesión' }).click(); await page.getByRole('button', { name: 'Listo' }).click(); await expect(notice(page)).toBeVisible(); await shot(page, info, '80-version-web');
    await notice(page).getByRole('button', { name: 'Actualizar' }).click(); await expect.poll(() => loads).toBe(1); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); await expect(notice(page)).toHaveCount(0); expect(await cached(page)).toEqual(['gym-nueva']); await expect(page.getByRole('button', { name: /^Empuje/ })).toBeVisible();
  });

  test('aceptar la versión nueva en una pestaña no corta lo que se hace en otra', async ({ page, context }) => {
    await page.goto('/'); await installed(page); const other = await context.newPage(); await other.goto('/ejercicios'); await other.getByRole('button', { name: 'Nuevo ejercicio' }).click(); await other.getByLabel('Nombre').fill('Remo en casa'); let loads = 0; other.on('load', () => loads++);
    await publish(page, 'otra'); await notice(page).getByRole('button', { name: 'Actualizar' }).click(); await expect.poll(() => cached(other)).toEqual(['gym-otra']); await other.waitForTimeout(500); expect(loads).toBe(0); await expect(other.getByLabel('Nombre')).toHaveValue('Remo en casa');
    // Cuando ya no hay nada a medias y nadie la mira, cambia ella también.
    const hide = () => other.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await hide(); await other.waitForTimeout(300); expect(loads).toBe(0); await other.getByRole('button', { name: 'Cancelar' }).click(); await hide(); await expect.poll(() => loads).toBe(1);
  });
});

test('cumple lo necesario para instalarse', async ({ page, request }, info) => {
  const m = await (await request.get('/manifest.webmanifest')).json(); expect(m.display).toBe('standalone');
  for (const i of m.icons) { const r = await request.get('/' + i.src); expect(r.headers()['content-type']).toBe('image/png'); expect((await r.body()).readUInt32BE(16)).toBe(parseInt(i.sizes)); }
  const sw = await request.get('/sw.js'); expect(sw.headers()['cache-control']).toBe('no-cache'); expect(await sw.text()).not.toMatch(/'__\w+__'/);
  await page.goto('/ajustes'); await expect(page.getByRole('link', { name: 'Aplicación para Android' })).toHaveAttribute('href', /releases\/latest\/download\/gym-tracker\.apk$/);
  if (info.project.name !== 'webkit') { const c = await page.context().newCDPSession(page); expect((await c.send('Page.getAppManifest')).errors).toEqual([]); }
});

test.describe('la APK', () => {
  /** La aplicación con la versión 30 instalada y dentro de su cuenta. `newest` es la que anuncia el servidor. */
  async function open(page: Page, baseURL: string, newest: () => number | null) {
    await native(page, { Timer: timer, Music: music({ allowed: true, playing: false }), Version: { get: { code: 30 } }, Screen: { awake: null, paint: null } }); await page.route('**/api/version', (r) => r.fulfill({ json: { protocol: 1, oldest: 1, apk: newest() } }));
    await serveShared(page); await page.goto('/cuenta'); await page.getByLabel('Dirección de tu servidor').fill(new URL(baseURL).host); await login(page, newAccount()); await expect(page.getByText('Todo está subido')).toBeVisible();
  }
  test('T12-C3 · la app avisa de la versión nueva, pero nunca con una sesión en marcha', async ({ page, baseURL }, info) => {
    let newest: number | null = 30; const errors = errorsOf(page); await open(page, baseURL!, () => newest); await page.goto('/'); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); await expect(notice(page)).toHaveCount(0); await page.goto('/ajustes'); await expect(page.getByText('Versión 1.0.30')).toBeVisible(); await expect(notice(page)).toHaveCount(0);
    newest = 31; await page.goto('/'); await expect(notice(page)).toContainText('Es la 1.0.31'); await expect(notice(page).getByRole('link', { name: 'Descargar' })).toHaveAttribute('href', 'https://github.com/DavidVerduin/gym-tracker/releases/latest/download/gym-tracker.apk'); await shot(page, info, '81-version-apk');
    await page.getByRole('button', { name: 'Empezar una sesión vacía' }).click(); await expect(page.getByText('Añade el primer ejercicio')).toBeVisible(); await expect(notice(page)).toHaveCount(0); const asked = page.waitForResponse('**/api/version'); await page.reload(); await asked; await expect(page.getByText('Añade el primer ejercicio')).toBeVisible(); await expect(notice(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Terminar sesión' }).click(); await expect(notice(page)).toBeVisible(); await notice(page).getByRole('button', { name: 'Ahora no' }).click(); await expect(notice(page)).toHaveCount(0); await page.reload(); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); await expect(notice(page)).toHaveCount(0);
    await page.getByRole('link', { name: 'Ajustes' }).click(); await expect(notice(page)).toBeVisible(); newest = 32; await page.goto('/'); await expect(notice(page)).toContainText('Es la 1.0.32'); expect(errors).toEqual([]);
  });

  test('T12-C4 · si el servidor ya no la entiende, lo dice, ofrece la nueva y conserva lo pendiente', async ({ page, baseURL }) => {
    await open(page, baseURL!, () => 31); await page.route('**/api/sync', (r) => r.fulfill({ status: 426, json: { error: 'Esta versión de la app es antigua', code: 'update' } })); await run(page, [session('Pendiente')]);
    await page.getByRole('button', { name: 'Sincronizar ahora' }).click(); await expect(page.getByText('Esta versión es antigua y no puede sincronizar')).toBeVisible(); await expect(notice(page).getByRole('link', { name: 'Descargar' })).toBeVisible();
    await page.goto('/'); await expect(page.locator('sync-badge')).toHaveText('Actualiza la app · 1 por subir'); await page.unroute('**/api/sync'); await synced(page); await expect(page.locator('sync-badge button')).toHaveCount(0);
  });
});
