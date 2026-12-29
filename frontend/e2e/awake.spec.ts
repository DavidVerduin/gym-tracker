import { expect, Page, test } from '@playwright/test';
import { a11y, errorsOf } from './helpers';
import { begin, DAY } from './session';

/** Sustituye el bloqueo de pantalla del navegador, que no todos traen, por uno que se puede contar. */
const watch = (page: Page) => page.addInitScript(() => {
  let held = 0; Object.assign(window, { held: () => held, drop: () => { held = 0; } });
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { held++; return { release: async () => { held--; } }; } } });
});
const held = (page: Page, n: number, what: string) => expect.poll(() => page.evaluate(() => (window as unknown as { held: () => number }).held()), { message: what }).toBe(n);

test('la pantalla sigue encendida solo durante la sesión, y se puede quitar en Ajustes', async ({ page }) => {
  const errors = errorsOf(page); await watch(page); await page.goto('/'); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); await held(page, 0, 'sin sesión');
  await begin(page, DAY); await held(page, 1, 'en la sesión');
  // Al esconder la pestaña el navegador lo suelta: hay que volver a pedirlo.
  await page.evaluate(() => { (window as unknown as { drop: () => void }).drop(); document.dispatchEvent(new Event('visibilitychange')); }); await held(page, 1, 'al volver a la pestaña');
  const box = page.getByRole('switch', { name: 'Pantalla encendida' }); await page.getByRole('link', { name: 'Ajustes' }).click(); await expect(box).toBeChecked(); await a11y(page, 'ajustes');
  await box.click(); await expect(box).not.toBeChecked(); await held(page, 0, 'quitado en Ajustes'); await page.reload(); await expect(box).not.toBeChecked(); await held(page, 0, 'sigue quitado al recargar');
  await box.click(); await held(page, 1, 'puesto otra vez'); await page.getByRole('link', { name: 'Sesión' }).click(); await page.getByRole('button', { name: 'Terminar sesión' }).click(); await expect(page).toHaveURL(/hecha/); await held(page, 0, 'al terminar'); expect(errors).toEqual([]);
});
