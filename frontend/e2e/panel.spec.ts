import { expect, Page, test } from '@playwright/test';
import { enter } from './account';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { music, native, timer } from './native';
import { begin, card, DAY, dump } from './session';

const PHONES = [[360, 640], [393, 852], [412, 915]] as const;
const list = (page: Page) => page.getByRole('list', { name: 'Ejercicios de la sesión' });
const names = (page: Page) => page.locator('session-card b').allTextContents();
const plus = (page: Page, name: string) => page.getByRole('button', { name: `+1 serie de ${name}` });

for (const [width, height] of PHONES) test(`T08-C1, T08-C2 · en ${width}×${height}, solo se mueve la lista y el tiempo ocupa el ancho`, async ({ page }, info) => {
  const errors = errorsOf(page); await page.setViewportSize({ width, height }); await native(page, { Timer: timer, Music: music({ allowed: true, title: 'Canción', artist: 'Grupo', cover: '', playing: true }) }); await page.goto('/'); await begin(page, DAY);
  const places = async () => Promise.all(['ui-clock section', 'ui-music section', '.strip'].map((s) => page.locator(s).boundingBox())), before = await places(); await shot(page, info, `50-panel-${width}`);
  await list(page).evaluate((e) => { e.scrollTop = e.scrollHeight; }); expect(await list(page).evaluate((e) => e.scrollTop)).toBeGreaterThan(100); expect(await places()).toEqual(before); expect(await page.evaluate(() => scrollY)).toBe(0);
  const [clock, song] = before; expect(clock!.y).toBe(0); expect(Math.round(song!.y + song!.height)).toBe(height); await expect(page.getByRole('link', { name: 'Progreso' })).toBeInViewport();
  // El tiempo, de la primera cifra a la última.
  const wide = () => page.getByRole('timer').evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width / innerWidth; }); expect(await wide()).toBeGreaterThanOrEqual(0.75);
  await page.evaluate(() => (window as any).tell('Timer', { running: true, elapsed: 3_723_000, allowed: true })); await expect(page.getByRole('timer')).toHaveAccessibleName(/^1:02:0/); expect(await wide()).toBeGreaterThanOrEqual(0.75); await fits(page); expect(errors).toEqual([]);
});

test('T08-C3 · un toque apunta la siguiente serie con el peso y las repeticiones de la última vez', async ({ page }) => {
  await page.goto('/'); await begin(page, [['c-barbell-bench-press-medium-grip', '60000:10:;60000:10:;62500:8:', 1], ['c-plank', '::45;::45'], ['c-pullups', ':8:']]); const t0 = await page.evaluate(() => Date.now());
  await plus(page, 'Press de banca con barra').click(); await expect(card(page, 'Press de banca')).toContainText('2 de 3 series'); await expect(card(page, 'Press de banca')).toContainText('62,5 kg × 8'); await expect(page.getByRole('status').filter({ hasText: 'serie 2' })).toContainText('Press de banca con barra, serie 2: 60 kg × 10');
  await plus(page, 'Press de banca con barra').click(); await plus(page, 'Plancha').click(); await plus(page, 'Dominadas').click(); await expect(card(page, 'Dominadas')).toContainText('1 de 1');
  const [sets] = await dump(page, 'set'), of = (i: number) => sets.filter((s) => s['item'] === `ses1-i${i}`).sort((a, b) => a['slot'] - b['slot']).map((s) => [s['slot'], s['weight'], s['reps'], s['secs']]);
  expect(of(0)).toEqual([[0, 60000, 10, null], [1, 60000, 10, null], [2, 62500, 8, null]]); expect(of(1)).toEqual([[0, null, null, 45]]); expect(of(2)).toEqual([[0, null, 8, null]]); expect(sets.find((s) => s['item'] === 'ses1-i1')!['at']).toBeGreaterThanOrEqual(t0);
});

test('T08-C4 · «Deshacer» deja la sesión exactamente como estaba', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY); const all = ['session', 'item', 'set'], before = await dump(page, ...all); await plus(page, 'Press de banca').click(); await expect(card(page, 'Press de banca')).toContainText('3 de 4'); expect(await dump(page, ...all)).not.toEqual(before);
  await page.getByRole('button', { name: 'Deshacer' }).click(); await expect(card(page, 'Press de banca')).toContainText('2 de 4'); expect(await dump(page, ...all)).toEqual(before); await expect(page.getByRole('button', { name: 'Deshacer' })).toHaveCount(0);
});

test('T08-C5 · el borde se llena con cada serie y, al completarlo, cambia de color y sale una marca', async ({ page }, info) => {
  await page.goto('/'); await begin(page, [['c-barbell-bench-press-medium-grip', Array(4).fill('60000:10:').join(';')]]); const c = card(page, 'Press de banca');
  /** Parte del borde pintada, medida punto a punto sobre el trazo. */
  const filled = () => c.locator('svg rect.on').evaluateAll((l) => { if (!l[0]) return 0; const d = l[0].getAttribute('stroke-dasharray')!.trim().split(/\s+/).map(Number); return d.filter((_, i) => i % 2 === 0).reduce((a, n) => a + n, 0) / 100; }), color = () => c.locator('rect.on').evaluate((e) => getComputedStyle(e).stroke);
  expect(await filled()).toBe(0); await expect(page.locator('.strip')).toContainText('0 de 1'); let first = '';
  for (const n of [1, 2, 3, 4]) { await plus(page, 'Press de banca').click(); await expect(c).toContainText(`${n} de 4`); expect(Math.abs((await filled()) - n / 4)).toBeLessThan(0.1); if (n === 1) first = await color(); if (n === 2) { await expect(page.getByRole('img', { name: 'completo' })).toHaveCount(0); await c.screenshot({ path: `test-results/shots/51-mitad-${info.project.name}.png` }); } }
  expect(await color()).not.toBe(first); await expect(page.getByRole('img', { name: 'Press de banca con barra completo' })).toBeVisible(); await expect(page.locator('.strip')).toContainText('1 de 1'); await a11y(page); await c.screenshot({ path: `test-results/shots/51-completo-${info.project.name}.png` });
});

test('T08-C6 · el orden nuevo se conserva al cerrar y en el otro dispositivo', async ({ page, browser }, info) => {
  const account = await enter(page); await page.goto('/'); await begin(page, DAY.slice(0, 4)); const [a, b, c, d] = await names(page);
  await page.getByRole('button', { name: 'Ordenar' }).click(); await expect(page.getByRole('button', { name: `Subir ${a}` })).toBeDisabled(); await expect(page.getByRole('button', { name: `Bajar ${d}` })).toBeDisabled(); await shot(page, info, '52-ordenar');
  await page.getByRole('button', { name: `Subir ${d}` }).click(); await expect.poll(() => names(page)).toEqual([a, b, d, c]); await expect(page.getByRole('button', { name: `Subir ${d}` })).toBeFocused(); await page.getByRole('button', { name: `Bajar ${a}` }).click(); await expect.poll(() => names(page)).toEqual([b, a, d, c]); await page.getByRole('button', { name: 'Hecho' }).click(); await expect(plus(page, b)).toBeVisible();
  await expect(page.locator('sync-badge')).toHaveText('Al día'); await page.reload(); await expect.poll(() => names(page)).toEqual([b, a, d, c]);
  const other = await (await browser.newContext()).newPage(); await enter(other, account); await other.goto('/'); await expect.poll(() => names(other)).toEqual([b, a, d, c]); await other.context().close();
});

test('T08-C7 · apuntar no toca el cronómetro, y reiniciarlo no toca las series ni la duración', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY); await expect(page.getByText('Sesión: 24 min')).toBeVisible(); const saved = () => page.evaluate(() => localStorage.getItem('gym.cronometro'));
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); const clock = await saved(); await plus(page, 'Press de banca').click(); await expect(card(page, 'Press de banca')).toContainText('3 de 4'); await page.getByRole('button', { name: 'Deshacer' }).click(); expect(await saved()).toBe(clock);
  const data = await dump(page, 'session', 'item', 'set'); await page.getByRole('button', { name: 'Reiniciar' }).click(); await page.getByRole('button', { name: 'Pausa' }).click(); expect(await saved()).not.toBe(clock); expect(await dump(page, 'session', 'item', 'set')).toEqual(data); await expect(page.getByText('Sesión: 24 min')).toBeVisible();
});

test('el panel con el texto al doble sigue sirviendo', async ({ page }, info) => {
  await page.goto('/'); await begin(page, DAY); await bigText(page); await fits(page); await uncut(page); expect((await list(page).boundingBox())!.height).toBeGreaterThan(200); await plus(page, 'Press de banca').click(); await expect(card(page, 'Press de banca')).toContainText('3 de 4'); await page.screenshot({ path: `test-results/shots/53-panel-doble-${info.project.name}.png` });
});
