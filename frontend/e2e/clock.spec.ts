import { expect, Page, test } from '@playwright/test';
import { errorsOf, fits, shot } from './helpers';
import { native, tell, timer } from './native';

const time = (page: Page) => page.getByRole('timer');
let since = 0;
const install = async (page: Page) => { since = Date.now(); await page.clock.install({ time: new Date('2026-06-01T10:00:00') }); await page.goto('/'); };
/** El reloj de la prueba no se para (la comprobación de accesibilidad lo necesita), así que se admite de más lo que haya durado la prueba. */
const reads = (page: Page, from: number) => expect.poll(async () => { const s = (await time(page).getAttribute('aria-label'))!.split(':').reduce((a, x) => a * 60 + Number(x), 0); return s >= from && s <= from + 2 + (Date.now() - since) / 1000 ? 'bien' : s; }, { message: `${from} segundos` }).toBe('bien');
/** La pestaña se oculta y deja de ejecutarse, como al cambiar de aplicación, y vuelve al cabo de `ms`. */
async function away(page: Page, ms: number) {
  const hide = (hidden: boolean) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  await hide(true); await page.clock.fastForward(ms); await hide(false);
}

test('iniciar, pausar, seguir y reiniciar', async ({ page }, info) => {
  const errors = errorsOf(page); await install(page);
  await expect(time(page)).toHaveAccessibleName('00:00'); await shot(page, info, '01-parado');
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); await page.clock.runFor(65_000); await reads(page, 65); await shot(page, info, '02-en-marcha');
  await page.getByRole('button', { name: 'Pausa' }).click(); const paused = (await time(page).getAttribute('aria-label'))!; await page.clock.runFor(30_000); await expect(time(page)).toHaveAccessibleName(paused);
  await page.getByRole('button', { name: 'Seguir' }).click(); await page.clock.runFor(5_000); await reads(page, 70);
  await page.getByRole('button', { name: 'Reiniciar' }).click(); await page.clock.runFor(3_000); await reads(page, 3); await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible();
  await page.clock.runFor(3_600_000); await reads(page, 3603); await fits(page, 'más de una hora'); expect(errors).toEqual([]);
});

test('T02-C6 · al volver a la pestaña el tiempo es correcto, y también al recargar', async ({ page }) => {
  await install(page);
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); await away(page, 12 * 60_000 + 34_000); await reads(page, 754);
  await page.reload(); await page.clock.runFor(1_000); await reads(page, 755);
  await page.clock.setSystemTime(new Date('2026-06-01T08:00:00')); await page.clock.runFor(2_000); await reads(page, 757); // le atrasan la hora
});

test('en la APK, lo que tarda en llegar el tiempo de Android también cuenta', async ({ page }) => {
  since = Date.now(); const s = { running: true, elapsed: 60_000, allowed: true, at: since - 30_000 }; await native(page, { Timer: { ...timer, get: s } }); await page.goto('/'); await reads(page, 90);
  await tell(page, 'Timer', { ...s, running: false }); await expect(time(page)).toHaveAccessibleName('01:00'); // parado, no
});

test('dos pestañas enseñan el mismo cronómetro', async ({ page, context }) => {
  await page.goto('/'); const other = await context.newPage(); await other.goto('/');
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); await expect(other.getByRole('button', { name: 'Pausa' })).toBeVisible();
  await other.getByRole('button', { name: 'Pausa' }).click(); await expect(page.getByRole('button', { name: 'Seguir' })).toBeVisible();
  expect(await time(page).getAttribute('aria-label')).toBe(await time(other).getAttribute('aria-label'));
});
