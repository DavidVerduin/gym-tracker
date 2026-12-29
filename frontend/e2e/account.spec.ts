import { expect, Page, test } from '@playwright/test';
import { enter, login, newAccount, run, serveShared, session, sessions } from './account';
import { errorsOf, fits, shot } from './helpers';
import { music, native, timer } from './native';

const badge = (page: Page) => page.locator('sync-badge button');
const sync = (page: Page) => page.getByRole('button', { name: 'Sincronizar ahora' }).click();

test('T05-C5 · «N por subir» llega a cero solo cuando el servidor lo confirma', async ({ page, browser }, info) => {
  await serveShared(page); const account = await enter(page); let mode = 'cut';
  // El servidor lo recibe y lo guarda, pero la confirmación se pierde por el camino.
  await page.route('**/api/sync', async (r) => { if (mode === 'ok') return r.continue(); if (mode === 'lost') await r.fetch(); return r.abort(); });
  await page.goto('/'); await expect(badge(page)).toHaveText('Sin conexión'); await run(page, [session('Empuje')]); await expect(badge(page)).toHaveText('Sin conexión · 1 por subir'); await shot(page, info, '20-sin-conexion');
  await badge(page).click(); await expect(page.getByRole('status').filter({ hasText: 'Falta 1 cambio por subir' })).toBeVisible();
  mode = 'lost'; const received = page.waitForRequest('**/api/sync'); await sync(page); await received; await page.waitForTimeout(500); await expect(page.getByText('Falta 1 cambio por subir')).toBeVisible();
  await page.reload(); await expect(page.getByText('Falta 1 cambio por subir')).toBeVisible();
  mode = 'ok'; await sync(page); await expect(page.getByText('Todo está subido')).toBeVisible(); await page.getByRole('link', { name: 'Volver' }).click(); await expect(badge(page)).toHaveText('Al día');
  // En otro dispositivo aparece, y una sola vez.
  const other = await (await browser.newContext()).newPage(); await serveShared(other); await enter(other, account); expect(await sessions(other)).toEqual(['Empuje']); await other.context().close();
});

test('sin cuenta se apunta igual, y al entrar se sube', async ({ page }, info) => {
  const errors = errorsOf(page); await serveShared(page); await page.goto('/'); await expect(badge(page)).toHaveText('Solo en este dispositivo'); await run(page, [session('Antes de entrar')]);
  await badge(page).click(); await shot(page, info, '21-entrar'); const account = newAccount();
  await login(page, { ...account, password: 'no-es-esta' }); await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos');
  await login(page, account); await expect(page.getByText('Todo está subido')).toBeVisible(); await expect(page.getByText('Este dispositivo')).toBeVisible(); await shot(page, info, '22-cuenta'); expect(await sessions(page)).toEqual(['Antes de entrar']); expect(errors).toEqual([]);
});

test('retirar un dispositivo: deja de sincronizar sin perder nada, y al volver a entrar lo sube', async ({ page, browser }, info) => {
  await serveShared(page); const account = await enter(page), lost = await (await browser.newContext()).newPage(); await serveShared(lost); await enter(lost, account); await sync(page);
  page.on('dialog', (d) => d.accept()); await page.reload(); await page.getByRole('button', { name: /^Retirar/ }).click(); await expect(page.getByText('Dispositivo retirado')).toBeVisible(); await expect(page.getByRole('button', { name: /^Retirar/ })).toHaveCount(0);
  await run(lost, [session('Pendiente')]); await sync(lost); await expect(lost.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible(); await lost.goto('/'); await expect(badge(lost)).toHaveText('Vuelve a entrar · 1 por subir'); await fits(lost, 'volver a entrar');
  await badge(lost).click(); await login(lost, account); await expect(lost.getByText('Todo está subido')).toBeVisible(); await sync(page); await expect.poll(() => sessions(page)).toEqual(['Pendiente']);
  // Cambiar la contraseña saca a los demás.
  await page.getByLabel('Contraseña actual').fill(account.password); await page.getByLabel(/Contraseña nueva/).fill('otra-clave-larga'); await page.getByRole('button', { name: 'Cambiar', exact: true }).click(); await expect(page.getByText('Contraseña cambiada')).toBeVisible(); await shot(page, info, '23-clave-cambiada');
  await sync(lost); await expect(lost.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible(); await login(lost, { ...account, password: 'otra-clave-larga' }); await expect(lost.getByText('Todo está subido')).toBeVisible(); await lost.context().close();
});

test('cerrar sesión o entrar con otra cuenta borra lo de aquí, avisando de lo que falta por subir', async ({ page }) => {
  await serveShared(page); await enter(page); await run(page, [session('De la primera')]); await page.route('**/api/sync', (r) => r.abort()); await sync(page);
  const said: string[] = []; let yes = false; page.on('dialog', (d) => { said.push(d.message()); return yes ? d.accept() : d.dismiss(); });
  await page.getByRole('button', { name: /Cerrar sesión/ }).click(); expect(said.pop()).toContain('Falta 1 cambio por subir'); expect(await sessions(page)).toEqual(['De la primera']);
  await page.unroute('**/api/sync'); await page.context().clearCookies(); await sync(page); await expect(page.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible();
  const second = newAccount(); await login(page, second); await expect.poll(() => said.pop()).toMatch(/es de «prueba-.*falta 1 cambio/); expect(await sessions(page)).toEqual(['De la primera']); await expect(page.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible();
  yes = true; await login(page, second); await expect(page.getByRole('heading', { name: `Hola, ${second.user}` })).toBeVisible(); await expect(page.getByText('Todo está subido')).toBeVisible(); expect(await sessions(page)).toEqual([]);
  await page.getByRole('button', { name: /Cerrar sesión/ }).click(); await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible(); expect((await page.context().cookies()).filter((c) => c.name === 'gym_session')).toEqual([]);
});

test('en la APK se escribe la dirección del servidor y entra con su propia llave', async ({ page, baseURL }, info) => {
  await native(page, { Timer: timer, Music: music({ allowed: true, playing: false }) }); await serveShared(page); await page.goto('/cuenta'); const account = newAccount(), server = page.getByLabel('Dirección de tu servidor');
  await server.fill('http://gym.example.com'); await login(page, account); await expect(page.getByRole('alert')).toContainText('https://'); await expect(page.getByText('va sin cifrar')).toHaveCount(0);
  await server.fill(new URL(baseURL!).host); await expect(page.getByText('va sin cifrar')).toBeVisible(); await shot(page, info, '24-entrar-apk');
  await login(page, account); await expect(page.getByText('Todo está subido')).toBeVisible(); await expect(page.getByText(baseURL!)).toBeVisible(); expect(await page.context().cookies()).toEqual([]);
  await run(page, [session('Desde el móvil')]); await sync(page); await expect(page.getByText('Todo está subido')).toBeVisible();
});
