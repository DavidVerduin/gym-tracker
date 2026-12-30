import { expect, Page, test } from '@playwright/test';
import { CATALOG } from '@shared/src/exercises.js';
import { enter, newAccount, synced } from './account';
import { errorsOf, fits, shot } from './helpers';

const search = (page: Page, text: string) => page.getByRole('searchbox', { name: 'Buscar ejercicio' }).fill(text);
const row = (page: Page, name: string) => page.getByRole('listitem').filter({ hasText: name });
/** Una foto de verdad, hecha con el propio navegador. */
const picture = (page: Page, width = 1600, height = 1200) => page.evaluate(async ([w, h]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.fillStyle = 'rebeccapurple'; g.fillRect(0, 0, w, h); g.fillStyle = 'gold'; g.fillRect(w / 4, h / 4, w / 2, h / 2);
  return c.toDataURL('image/png').split(',')[1];
}, [width, height]).then((b) => ({ name: 'maquina.png', mimeType: 'image/png', buffer: Buffer.from(b, 'base64') }));

test('T06-C5 · sin fotos descargadas, cada ejercicio enseña un dibujo de su grupo muscular', async ({ page }, info) => {
  const errors = errorsOf(page); await enter(page); await page.goto('/ejercicios'); await expect(page.getByText('776 ejercicios')).toBeVisible(); await shot(page, info, '30-ejercicios');
  // Se baja hasta el final: salen todos, y todos con el músculo principal pintado y a la vista. Los de cardio, con el dibujo de su tipo.
  await expect.poll(async () => { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); return page.getByRole('listitem').count(); }, { timeout: 30_000, intervals: [50] }).toBe(CATALOG.length);
  const bad = await page.getByRole('listitem').evaluateAll((l) => l.filter((e) => { const box = e.querySelector('body-figure, cardio-figure')?.getBoundingClientRect(), on = [...e.querySelectorAll('path.l2, path.on')].map((p) => p.getBoundingClientRect()); return !box || !on.some((r) => r.width > 3 && r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top); }).map((e) => e.textContent));
  expect(bad).toEqual([]); await expect(page.locator('exercise-photo cardio-figure')).toHaveCount(35); await expect(page.locator('exercise-photo img')).toHaveCount(0); expect(errors).toEqual([]);
});

test('buscar y ver un ejercicio', async ({ page }, info) => {
  await page.goto('/ejercicios'); await search(page, 'jalon'); await expect(page.getByRole('listitem').first()).toContainText('Jalón al pecho, agarre ancho'); await search(page, ''); await page.getByRole('combobox', { name: 'Músculo' }).selectOption({ label: 'Gemelos' }); await expect(page.getByText('15 ejercicios')).toBeVisible();
  await row(page, 'Gemelos burro').getByRole('button').click(); await expect(page.getByRole('dialog', { name: 'Gemelos burro' })).toBeVisible(); await expect(page.getByRole('dialog').getByText('Solo repeticiones')).toBeVisible(); await shot(page, info, '31-ejercicio');
  await page.getByRole('button', { name: 'Cerrar' }).click(); await search(page, 'no hay nada así'); await expect(page.getByText('0 ejercicios')).toBeVisible();
});

test('T06-C3 · un ejercicio propio con foto, creado sin conexión, aparece en el otro dispositivo al reconectar', async ({ page, context, browser }, info) => {
  const account = await enter(page), other = await (await browser.newContext()).newPage(); await enter(other, account); await page.getByRole('link', { name: 'Volver' }).click(); await page.getByRole('link', { name: 'Preparar' }).click(); await page.getByRole('link', { name: 'Ejercicios' }).click(); const file = await picture(page); await context.setOffline(true);
  await page.getByRole('button', { name: 'Nuevo ejercicio' }).click(); await page.getByRole('button', { name: 'Guardar' }).click(); await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Nombre').fill('Press en la máquina roja'); await page.getByRole('button', { name: 'Guardar' }).click(); await expect(page.getByRole('alert')).toHaveText('Elige el músculo principal');
  await page.getByLabel('Músculo principal').selectOption({ label: 'Pecho' }); await page.getByRole('dialog').getByRole('button', { name: 'Tríceps' }).click(); await page.getByLabel('Elegir foto').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('esto no es una foto') }); await expect(page.getByRole('alert')).toContainText('no es una foto');
  await page.getByLabel('Elegir foto').setInputFiles(file); await expect(page.getByAltText('Foto del ejercicio')).toBeVisible(); await shot(page, info, '32-nuevo-ejercicio'); await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(row(page, 'Press en la máquina roja').locator('img')).toBeVisible(); await expect(page.getByRole('listitem').first()).toContainText('Tuyo · Pecho · Máquina'); await page.reload().catch(() => {}); // sin red no carga: se vuelve con ella
  await context.setOffline(false); await synced(page);
  await other.goto('/ejercicios'); const there = row(other, 'Press en la máquina roja').locator('img'); await expect(there).toBeVisible(); expect(await there.evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight])).toEqual([1000, 750]);
  // Ya no hace falta la red para verla. Quitarlo se puede deshacer.
  await other.route('**/api/**', (r) => r.abort()); await other.reload(); await expect(there).toBeVisible(); await row(other, 'Press en la máquina roja').getByRole('button').click(); await other.getByRole('button', { name: 'Quitar' }).click(); await expect(there).toHaveCount(0); await other.getByRole('button', { name: 'Deshacer' }).click(); await expect(there).toBeVisible();
  await row(other, 'Press en la máquina roja').getByRole('button').click(); await other.getByRole('button', { name: 'Cambiar' }).click(); await expect(other.getByRole('dialog').getByRole('button', { name: 'Tríceps' })).toHaveAttribute('aria-pressed', 'true'); await other.getByLabel('Nombre').fill('Press de la esquina'); await other.getByRole('button', { name: 'Guardar' }).click(); await expect(row(other, 'Press de la esquina').locator('img')).toBeVisible(); await fits(other, 'ejercicio cambiado'); await other.context().close();
});

test('las fotos del catálogo se piden una vez y quedan en el dispositivo', async ({ page }) => {
  await enter(page, newAccount()); const jpeg = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d')!.fillRect(0, 0, 60, 40); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64'); let asked = 0;
  await page.route('**/api/photos/c-*', (r) => { asked++; return r.fulfill({ contentType: 'image/jpeg', body: jpeg }); }); await page.goto('/ejercicios'); await search(page, 'press militar'); await expect(page.getByRole('listitem').first().locator('img')).toBeVisible(); await expect(page.locator('exercise-photo body-figure')).toHaveCount(0);
  await page.route('**/api/photos/c-*', (r) => r.abort()); const before = asked; await page.reload(); await search(page, 'press militar'); await expect(page.getByRole('listitem').first().locator('img')).toBeVisible(); expect(asked).toBe(before);
});
