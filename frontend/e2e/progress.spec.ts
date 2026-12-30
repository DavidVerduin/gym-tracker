import { expect, Page, test } from '@playwright/test';
import { oneRep } from '@shared/src/progress.js';
import { serveShared } from './account';
import { bigText, errorsOf, fits, shot, uncut } from './helpers';
import { begin, card, type Row } from './session';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), DAY = 86_400_000, BENCH = 'c-barbell-bench-press-medium-grip', NOW = new Date('2026-06-15T16:00:00Z').getTime();
/** Sesiones hechas hace esos días. */
async function past(page: Page, ...list: [number, Row[]][]) {
  await page.clock.setFixedTime(NOW); await page.goto('/'); await serveShared(page); for (const [ago, rows] of list) await begin(page, rows, { id: `dia${ago}`, name: `Hace ${ago}`, start: NOW - ago * DAY, end: NOW - ago * DAY + 3_600_000 });
}
const BENCHES: [number, Row[]][] = [[400, [[BENCH, '50000:10:', 1]]], [200, [[BENCH, '55000:10:;55000:8:', 2]]], [60, [[BENCH, '60000:10:;60000:9:;62500:8:', 3], ['c-plank', '::45;::60', 2]]], [30, [[BENCH, '65000:6:;40000:15:', 2]]], [2, [[BENCH, '62500:10:;62500:10:', 2]]]];
const chart = (page: Page) => page.getByRole('slider'), read = (page: Page) => page.locator('line-chart p');
/** Los valores dibujados, sacados de la altura de cada punto y de las marcas del eje. Con `expect.poll`: el repintado llega un instante después del toque. */
const drawn = (page: Page) => page.locator('line-chart').evaluate((e) => {
  const num = (s: string) => Number(s.replace('.', '').replace(',', '.')), [a, b] = [...e.querySelectorAll('.grid')].map((l) => Number(l.getAttribute('y1'))), [ta, tb] = [...e.querySelectorAll('text[text-anchor=end][dy]')].map((t) => num(t.textContent!));
  return e.querySelector('polyline')!.getAttribute('points')!.split(' ').map((p) => Math.round((ta + ((tb - ta) * (Number(p.split(',')[1]) - a)) / (b - a)) * 10) / 10);
});

test('mejores marcas, periodos y medidas de un ejercicio', async ({ page }, info) => {
  const errors = errorsOf(page); await past(page, ...BENCHES); await page.goto('/progreso'); await expect(page.locator('a.panel')).toHaveCount(2); await expect(page.locator('a.panel').first()).toContainText('Press de banca con barraHace 2 días · 5 sesiones'); await shot(page, info, '110-progreso'); await page.getByRole('link', { name: /Press de banca/ }).click();
  await expect(page.getByRole('region', { name: 'Mejores marcas' }).locator('dd')).toHaveText(['65 kg65 kg × 6 · 16 may 2026', '83,3 kg62,5 kg × 10 · 13 jun 2026', '1.640 kg16 abr 2026']); await expect.poll(() => drawn(page)).toEqual([62.5, 65, 62.5]); await expect(read(page)).toHaveText('62,5 kg13 jun 2026'); await shot(page, info, '111-ejercicio');
  await button(page, '1 año').click(); await expect.poll(() => drawn(page)).toEqual([55, 62.5, 65, 62.5]); await button(page, 'Todo').click(); await expect.poll(() => drawn(page)).toEqual([50, 55, 62.5, 65, 62.5]);
  await page.getByLabel('Qué mirar').selectOption({ label: 'Volumen' }); await expect.poll(async () => (await drawn(page)).map((v) => Math.round(v))).toEqual([500, 990, 1640, 990, 1250]);
  // Con las flechas, con el ratón o con el dedo se lee cada punto.
  await chart(page).focus(); await page.keyboard.press('Home'); await expect(read(page)).toHaveText('500 kg11 may 2025'); await expect(chart(page)).toHaveAttribute('aria-valuetext', '11 may 2025: 500 kg'); await page.keyboard.press('ArrowRight'); await expect(read(page)).toHaveText('990 kg27 nov 2025'); const b = (await chart(page).boundingBox())!; await page.mouse.move(b.x + b.width - 4, b.y + 30); await expect(read(page)).toHaveText('1.250 kg13 jun 2026'); await page.mouse.move(b.x + 70, b.y + 100); await expect(read(page)).toHaveText('500 kg11 may 2025');
  await page.goto('/progreso/c-plank'); await expect(page.getByRole('region', { name: 'Mejores marcas' }).locator('dd')).toHaveText(['1 min16 abr 2026', '1 min 45 s16 abr 2026']); await expect(page.locator('line-chart circle')).toHaveCount(2); await page.goto('/progreso/c-crunches'); await expect(page.getByText('Aún no lo has hecho')).toBeVisible(); expect(errors).toEqual([]);
});

test('la repetición máxima dice que es una estimación y de dónde sale', async ({ page }, info) => {
  await past(page, ...BENCHES, [4, [['c-barbell-squat', '50000:15:', 1]]], [1, [['c-barbell-squat', '50000:20:', 1]]]); await page.goto(`/progreso/${BENCH}`); await page.getByLabel('Qué mirar').selectOption({ label: 'Repetición máxima estimada' }); await expect(page.getByText('Es una estimación')).toContainText('Solo cuenta las series de 12 repeticiones o menos');
  await expect.poll(() => drawn(page)).toEqual([80, oneRep(65, 6), Math.round(oneRep(62.5, 10)! * 10) / 10]); await shot(page, info, '112-estimada'); await page.goto('/progreso/c-barbell-squat'); await expect(page.getByRole('region', { name: 'Mejores marcas' }).locator('dt')).toHaveText(['Peso máximo', 'Volumen']); await page.getByLabel('Qué mirar').selectOption({ label: 'Repetición máxima estimada' }); await expect(page.getByText('no hay series de 12 repeticiones o menos')).toBeVisible();
});

test('T16-C3 · corregir una serie antigua corrige la gráfica', async ({ page }) => {
  await past(page, ...BENCHES); await page.goto(`/progreso/${BENCH}`); await expect.poll(() => drawn(page)).toEqual([62.5, 65, 62.5]); await page.getByText('Ver como tabla').click(); await page.getByRole('link', { name: '16 may 2026' }).click(); await page.getByRole('link', { name: 'Corregir' }).click();
  await card(page, 'Press de banca').locator('.open').click(); const sheet = page.getByRole('dialog'); await sheet.getByRole('button', { name: 'Serie 1' }).click(); await expect(sheet.getByRole('textbox', { name: 'Peso' })).toHaveValue('65'); await sheet.getByRole('textbox', { name: 'Peso' }).fill('56'); await sheet.getByRole('textbox', { name: 'Peso' }).press('Enter'); await sheet.getByRole('button', { name: 'Cerrar' }).click(); await button(page, 'Listo').click(); await expect(page.getByText('16 de mayo')).toBeVisible();
  await page.goto(`/progreso/${BENCH}`); await expect(page.locator('line-chart')).toBeVisible(); await expect.poll(() => drawn(page)).toEqual([62.5, 56, 62.5]); await expect(page.getByRole('region', { name: 'Mejores marcas' }).locator('dd').first()).toHaveText('62,5 kg62,5 kg × 8 · 16 abr 2026');
});

test('T16-C5 · la gráfica también se puede leer como tabla', async ({ page }, info) => {
  await past(page, ...BENCHES); await page.goto(`/progreso/${BENCH}`); await button(page, 'Todo').click(); await page.getByText('Ver como tabla').click(); const table = page.getByRole('table', { name: 'Peso máximo en cada sesión' }); await expect(table.getByRole('columnheader')).toHaveText(['Sesión', 'Series', 'Peso máximo']);
  await expect(table.getByRole('row')).toHaveText([/^Sesión/, '13 jun 202662,5 kg × 10, 1062,5 kg', '16 may 202665 kg × 6 · 40 kg × 1565 kg', '16 abr 202660 kg × 10, 9 · 62,5 kg × 862,5 kg', '27 nov 202555 kg × 10, 855 kg', '11 may 202550 kg × 1050 kg']);
  expect((await table.getByRole('row').locator('td:last-child').allTextContents()).map((t) => parseFloat(t.replace(',', '.'))).reverse(), 'los mismos valores que la gráfica').toEqual(await drawn(page)); await table.scrollIntoViewIfNeeded(); await shot(page, info, '113-tabla');
  await bigText(page); await fits(page); await uncut(page); await page.screenshot({ path: `test-results/shots/114-ejercicio-doble-${info.project.name}.png`, fullPage: true });
});

test('T16-C4 y T27-C8 · con tres años de datos, el progreso y la lista de sesiones abren en menos de un segundo', async ({ page }, info) => {
  test.slow(); await page.goto('/'); await serveShared(page);
  const made = await page.evaluate(async () => {
    const { openEngine } = await import('/shared/client/engine.js' as string), e = await openEngine({ name: 'gym', channel: new BroadcastChannel('gym') }), now = Date.now(), X = ['c-barbell-bench-press-medium-grip', 'c-barbell-squat', 'c-pullups', 'c-seated-cable-rows', 'c-standing-military-press', 'c-dumbbell-bicep-curl', 'c-barbell-deadlift', 'c-wide-grip-lat-pulldown'];
    for (let k = 0; k < 450; k += 50) await e.run(Array.from({ length: 50 }, (_, j) => k + j).flatMap((s) => { const start = now - (450 - s) * 2.4 * 86_400_000; return [{ do: 'create', entity: 'session', id: `s${1000 + s}`, fields: { name: `Día ${s}`, start, end: start + 3_600_000 } }, ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const item = `s${1000 + s}-i${i}`, w = 40_000 + s * 100; return [{ do: 'create', entity: 'item', id: item, fields: { session: `s${1000 + s}`, exercise: i ? X[(s + i) % 7 + 1] : X[0], order: i, plan: Array(4).fill(`${w}:10:`).join(';') } }, ...[0, 1, 2, 3].map((slot) => ({ do: 'create', entity: 'set', id: `${item}-s${slot}`, fields: { item, slot, at: start + slot, weight: w, reps: 10, secs: null } }))]; })]; }));
    const n = ['session', 'set'].map((x) => e.all(x).length); e.close(); return n;
  }); expect(made).toEqual([450, 10_800]);
  /** Lo que se tarda desde el toque hasta que está pintado. */
  const opens = (touch: string, seen: string) => page.evaluate(([a, b]) => new Promise<number>((ok) => { const t = performance.now(), look = () => (document.querySelector(b) ? requestAnimationFrame(() => setTimeout(() => ok(performance.now() - t))) : requestAnimationFrame(look)); document.querySelector<HTMLElement>(a)!.click(); look(); }), [touch, seen]);
  await page.goto('/'); await expect(page.getByRole('link', { name: 'Progreso' })).toBeVisible(); await expect(page.getByRole('heading', { name: 'Repetir' })).toBeVisible(); const list = await opens('ui-nav a[href="/progreso"]', 'page-progress a.panel'), days = await opens('a[href="/sesiones"]', 'page-sessions section:last-of-type li:last-child'); await expect(page.locator('page-sessions li')).toHaveCount(450); await page.goBack(); await expect(page.locator('page-progress a.panel').first()).toBeVisible(); const one = await opens(`a[href="/progreso/c-barbell-bench-press-medium-grip"]`, 'line-chart polyline'), all = await opens('.chip:last-child', 'line-chart polyline'), table = await opens('summary', 'tbody tr:nth-child(100)');
  // Al poco de abrirse, la aplicación deja una copia en un bloque para que la próxima vez sea rápida.
  await expect.poll(() => page.evaluate(() => new Promise((ok) => { const q = indexedDB.open('gym'); q.onsuccess = () => { const g = q.result.transaction('block').objectStore('block').get('loose'); g.onsuccess = () => { q.result.close(); ok(g.result ?? null); }; }; })), { timeout: 30_000 }).toEqual([]);
  const start = Date.now(); await page.reload(); await expect(page.locator('line-chart polyline')).toBeVisible(); const cold = Date.now() - start; info.annotations.push({ type: 'tiempos', description: JSON.stringify({ list, days, one, all, table, cold }) }); console.log(info.project.name, JSON.stringify({ list, days, one, all, table, cold }));
  for (const [what, ms] of Object.entries({ 'la lista': list, 'las sesiones': days, 'un ejercicio': one, 'cambiar de periodo': all, 'la tabla': table, 'la aplicación, desde cero': cold })) expect(ms, what).toBeLessThan(1000);
});
