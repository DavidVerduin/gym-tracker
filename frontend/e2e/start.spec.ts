import { expect, Page, test } from '@playwright/test';
import { enter, serveShared } from './account';
import { bigText, errorsOf, fits, shot, uncut } from './helpers';
import { begin, card, DAY, dump } from './session';

const BENCH = 'c-barbell-bench-press-medium-grip', H = 3_600_000;
const plus = (page: Page, name: string) => page.getByRole('button', { name: `+1 serie de ${name}` }).click();
const state = async (page: Page) => (await dump(page, 'session', 'item', 'set')).map((l) => l.map((x) => ({ ...x, end: x['end'] ?? null })));
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

test('empezar desde cero, añadir ejercicios y repetir la sesión otro día con lo último que se hizo', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await serveShared(page); await shot(page, info, '70-primera-vez'); await button(page, 'Empezar una sesión vacía').click(); await expect(page.getByText('Añade el primer ejercicio')).toBeVisible(); await expect(page.getByText('Sesión: 0 min')).toBeVisible(); await shot(page, info, '71-vacia');
  await button(page, 'Añadir ejercicio').click(); const picker = page.getByRole('dialog', { name: 'Añadir ejercicios' }); await picker.getByRole('searchbox').fill('press de banca con barra'); await picker.getByRole('listitem').first().getByRole('button').click(); await expect(picker.getByRole('listitem').first()).toContainText('Añadido'); await picker.getByRole('searchbox').fill('plancha'); await picker.getByRole('listitem').first().getByRole('button').click(); await expect(page.getByRole('status').filter({ hasText: 'añadido' }).first()).toBeVisible(); await shot(page, info, '72-anadir'); await button(page, 'Listo').click(); await expect(picker).toHaveCount(0);
  await plus(page, 'Press de banca con barra'); const sheet = page.getByRole('dialog'); await sheet.getByRole('textbox', { name: 'Peso' }).fill('60'); await sheet.getByRole('textbox', { name: 'Peso' }).press('Enter'); await sheet.getByRole('button', { name: 'Marcar todas hechas' }).click(); await sheet.getByRole('button', { name: 'Cerrar' }).click(); await plus(page, 'Plancha');
  await button(page, 'Terminar sesión').click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); await page.getByLabel('Nombre').fill('Empuje'); await page.getByLabel('Nombre').press('Enter'); await button(page, 'Listo').click();
  await shot(page, info, '73-repetir'); await expect(button(page, /^Empuje/)).toContainText('Hoy · 2 ejercicios: Press de banca con barra, Plancha'); await button(page, /^Empuje/).click(); await expect(card(page, 'Press de banca')).toContainText('0 de 3 series'); await expect(card(page, 'Press de banca')).toContainText('60 kg × 10'); await expect(card(page, 'Plancha')).toContainText('0 de 3'); expect(errors).toEqual([]);
});

test('T10-C1 · cerrar la app en cualquier momento y volver deja la misma sesión, con las mismas series y el mismo tiempo', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY.slice(0, 3)); const clock = () => page.evaluate(() => localStorage.getItem('gym.cronometro'));
  const steps: (() => Promise<unknown>)[] = [
    () => page.getByRole('button', { name: 'Iniciar', exact: true }).click(), () => plus(page, 'Press de banca con barra'), () => button(page, 'Pausa').click(), () => plus(page, 'Jalón al pecho, agarre ancho'), () => button(page, 'Seguir').click(),
    async () => { await card(page, 'Jalón').locator('.open').click(); await page.getByRole('dialog').getByRole('button', { name: 'Más peso' }).click(); await expect(page.getByRole('dialog').getByRole('textbox', { name: 'Peso' })).toHaveValue('55'); },
    async () => { await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click(); await button(page, 'Ordenar').click(); await button(page, 'Bajar Sentadilla con barra').click(); await expect(page.locator('session-card b').first()).toHaveText('Press de banca con barra'); },
  ];
  for (const step of steps) { await step(); await expect.poll(async () => page.locator('ui-toasts p.bad').count()).toBe(0); await page.waitForTimeout(150); const before = [await state(page), await clock()]; await page.reload(); await expect(page.locator('session-card').first()).toBeVisible(); expect([await state(page), await clock()]).toEqual(before); }
  await expect(card(page, 'Press de banca')).toContainText('3 de 4'); await expect(card(page, 'Jalón')).toContainText('1 de 4'); await expect(button(page, 'Pausa')).toBeVisible();
});

test('T10-C2 · el resumen dice la duración, lo hecho y lo que quedó sin hacer, y lo no hecho no cuenta', async ({ page }, info) => {
  await page.goto('/'); const start = await page.evaluate(() => Date.now()) - 65 * 60_000; await begin(page, DAY.slice(0, 3), { start }); await button(page, 'Terminar sesión').click(); await expect(page).toHaveURL(/hecha/);
  const part = (name: string) => page.getByRole('region', { name }); await expect(part('La sesión')).toContainText('1 h 5 min'); await expect(part('La sesión').locator('dd')).toHaveText(['1 h 5 min', '2', '6']); expect(await part('Hecho').getByRole('listitem').allTextContents()).toEqual(['Sentadilla con barra80 kg × 8, 8, 8, 8', 'Press de banca con barra60 kg × 10, 10']);
  expect(await part('Sin hacer').getByRole('listitem').allTextContents()).toEqual(['Press de banca con barraFaltaron 2 de 4 series', 'Jalón al pecho, agarre ancho4 series']); await shot(page, info, '74-resumen'); expect((await dump(page, 'set'))[0]).toHaveLength(6); await page.reload(); await expect(part('Hecho')).toBeVisible(); await bigText(page); await fits(page); await uncut(page);
});

test('T10-C3 · una sesión terminada por error se vuelve a abrir como estaba', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY.slice(0, 3)); const before = await state(page); await button(page, 'Terminar sesión').click(); await expect(page).toHaveURL(/hecha/); expect(await state(page)).not.toEqual(before); await button(page, 'Volver a abrir').click();
  await expect(page.locator('session-card')).toHaveCount(3); expect(await state(page)).toEqual(before); await expect(page.getByText(/Sesión: 24 min/)).toBeVisible();
});

test('T10-C4 · solo hay una sesión en marcha, y se ve igual en los dos dispositivos', async ({ page, browser }) => {
  const account = await enter(page), other = await (await browser.newContext()).newPage(); await enter(other, account); await other.goto('/'); await expect(button(other, 'Empezar una sesión vacía')).toBeVisible();
  await page.goto('/'); await begin(page, DAY.slice(0, 2)); await page.reload(); await expect(page.locator('sync-badge')).toHaveText('Al día'); const look = (p: Page) => p.evaluate(() => dispatchEvent(new Event('focus'))); await expect.poll(async () => { await look(other); return other.locator('session-card').count(); }).toBe(2); await expect(button(other, 'Empezar una sesión vacía')).toHaveCount(0);
  await plus(other, 'Press de banca con barra'); await expect.poll(async () => { await look(page); return card(page, 'Press de banca').textContent(); }).toContain('3 de 4'); await button(page, 'Terminar sesión').click(); await expect(page).toHaveURL(/hecha/); await expect.poll(async () => { await look(other); return button(other, 'Empezar una sesión vacía').count(); }).toBe(1);
  // Las dos sin conexión: cada una empieza la suya y, al volver, queda una con todo lo hecho.
  await page.goto('/'); await page.context().setOffline(true); await other.context().setOffline(true); for (const [p, n] of [[page, 'press militar'], [other, 'dominadas']] as const) { await button(p, 'Empezar una sesión vacía').click(); await button(p, 'Añadir ejercicio').click(); await p.getByRole('searchbox').fill(n); await p.locator('exercise-picker').getByRole('listitem').first().getByRole('button').click(); await button(p, 'Listo').click(); await card(p, n === 'dominadas' ? 'Dominadas' : 'Press militar').locator('.open').click(); if (n !== 'dominadas') { await p.getByRole('textbox', { name: 'Peso' }).fill('30'); await p.getByRole('textbox', { name: 'Peso' }).press('Enter'); } await p.getByRole('button', { name: 'Marcar todas hechas' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click(); }
  await page.context().setOffline(false); await other.context().setOffline(false);
  for (const p of [page, other]) { await expect.poll(async () => { await look(page); await look(other); return (await p.locator('session-card b').allTextContents()).sort(); }, { timeout: 20_000, intervals: [500] }).toEqual(['Dominadas', 'Press militar']); await expect(card(p, 'Dominadas')).toContainText('3 de 3'); await expect(card(p, 'Press militar')).toContainText('3 de 3'); }
  await other.context().close();
});

test('tras cuatro horas sin apuntar pregunta, y la sesión acaba en la última serie', async ({ page }, info) => {
  await page.goto('/'); const now = await page.evaluate(() => Date.now()); await begin(page, [[BENCH, '60000:10:;60000:10:', 2]], { start: now - 9 * H }); const ask = page.getByRole('dialog', { name: '¿Sigues entrenando?' }); await expect(ask).toBeVisible({ timeout: 15_000 }); await shot(page, info, '75-olvidada');
  await ask.getByRole('button', { name: 'Sigo entrenando' }).click(); await expect(ask).toHaveCount(0); await page.reload(); await expect(page.locator('session-card')).toBeVisible(); await expect(ask).toHaveCount(0); await page.evaluate(() => localStorage.removeItem('gym.sigo')); await page.reload(); await ask.getByRole('button', { name: 'Terminarla' }).click();
  await expect(page).toHaveURL(/hecha/); expect((await dump(page, 'session'))[0][0]['end']).toBe(now - 9 * H + 1000);
});

test('terminar justo después de apuntar no pierde la serie', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY.slice(2, 3)); await expect(card(page, 'Jalón')).toBeVisible(); await page.evaluate(() => { const b = (t: string) => [...document.querySelectorAll('button')].find((e) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim().startsWith(t))!; b('+1 serie').click(); b('Terminar').click(); });
  await expect(page).toHaveURL(/hecha/); await expect(page.getByRole('region', { name: 'Hecho' })).toContainText('Jalón al pecho, agarre ancho50 kg × 12'); expect((await dump(page, 'set'))[0]).toHaveLength(1);
});

test('una sesión sin nada apuntado no se guarda, y un ejercicio se quita con vuelta atrás', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY.slice(1, 3)); await card(page, 'Press de banca').locator('.open').click(); await button(page, 'Quitar ejercicio').click(); await expect(page.locator('session-card')).toHaveCount(1); await button(page, 'Deshacer').click(); await expect(card(page, 'Press de banca')).toContainText('2 de 4');
  await card(page, 'Press de banca').locator('.open').click(); await button(page, 'Quitar ejercicio').click(); await expect(page.locator('session-card')).toHaveCount(1); await button(page, 'Terminar sesión').click(); await expect(button(page, 'Empezar una sesión vacía')).toBeVisible(); expect((await state(page)).map((l) => l.length)).toEqual([0, 0, 0]); await button(page, 'Deshacer').click(); await expect(page.locator('session-card')).toHaveCount(1);
});

test('mientras se abre lo guardado no ofrece empezar otra sesión, y lo que se toca no se pierde', async ({ page }) => {
  const errors = errorsOf(page); await page.goto('/'); await begin(page, DAY);
  await page.addInitScript(() => { // un móvil lento: los datos tardan en abrirse
    const p = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'onsuccess')!;
    Object.defineProperty(IDBRequest.prototype, 'onsuccess', { ...p, set(this: IDBRequest, f: () => void) { p.set!.call(this, this instanceof IDBOpenDBRequest ? () => setTimeout(f, 2500) : f); } });
  });
  await page.reload(); await expect(page.getByRole('timer')).toBeVisible(); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toHaveCount(0); await expect(page.locator('session-card')).toHaveCount(0); await expect(page.locator('session-card')).toHaveCount(8);
  await page.goto('/ajustes'); await page.getByRole('radio', { name: 'Coral' }).check({ force: true }); await expect(page.locator('ui-toasts p')).toHaveCount(0);
  await expect.poll(async () => (await dump(page, 'prefs'))[0].map((x) => x['theme'])).toEqual(['coral']); expect(errors).toEqual([]);
});
