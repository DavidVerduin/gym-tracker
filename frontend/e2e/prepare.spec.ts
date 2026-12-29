import { expect, Page, test } from '@playwright/test';
import { enter, serveShared } from './account';
import { bigText, errorsOf, fits, shot, uncut } from './helpers';
import { begin, card, DAY, dump } from './session';

const BENCH = 'c-barbell-bench-press-medium-grip', DAY_MS = 86_400_000;
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const picker = (page: Page) => page.getByRole('dialog', { name: 'Añadir ejercicios' });
const badge = (page: Page) => page.locator('offline-badge');
async function add(page: Page, ...names: string[]) {
  await button(page, 'Añadir ejercicio').click(); for (const n of names) { await picker(page).getByRole('searchbox').fill(n); await picker(page).getByRole('listitem').first().getByRole('button').click(); await expect(picker(page).getByRole('listitem').first()).toContainText('Añadido'); } await button(page, 'Listo').click(); await expect(picker(page)).toHaveCount(0);
}
/** Una sesión nueva, desde la pestaña Preparar. */
async function prepare(page: Page, name: string, ...names: string[]) { await page.goto('/preparar'); await button(page, 'Nueva sesión').click(); await page.getByLabel('Nombre de la sesión').fill(name); await page.getByLabel('Nombre de la sesión').press('Enter'); await add(page, ...names); }
const past = async (page: Page, days: number, rows: typeof DAY, id: string) => { const start = await page.evaluate(() => Date.now()) - days * DAY_MS; await begin(page, rows, { id, name: 'Otro día', start, end: start + 3_600_000 }); };

test('T13-C3 · un ejercicio ya hecho entra con las series, el peso y las repeticiones de la última vez', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await serveShared(page); await past(page, 9, [[BENCH, '50000:12:', 1]], 'vieja'); await past(page, 2, [[BENCH, '60000:10:;60000:9:;62500:8:', 3], ['c-plank', '::45', 1]], 'nueva'); await page.reload();
  await page.goto('/preparar'); await expect(page.getByText('Prepara aquí tus sesiones')).toBeVisible(); await button(page, 'Nueva sesión').click(); await expect(page.getByText('Añade los ejercicios que vayas a hacer')).toBeVisible(); await shot(page, info, '80-preparar-vacia');
  await button(page, 'Añadir ejercicio').click(); const known = picker(page).getByRole('list', { name: 'Los que ya conoces' }); await expect(known.locator('b')).toHaveText(['Press de banca con barra', 'Plancha']); await expect(picker(page).getByRole('heading', { level: 3 })).toHaveText([/Los que ya conoces/, /Recomendados/]); await shot(page, info, '81-preparar-buscador');
  await known.getByRole('button', { name: /Press de banca/ }).click(); await expect(known.getByRole('button', { name: /Press de banca/ })).toContainText('Añadido'); await picker(page).getByRole('searchbox').fill('dominadas'); await expect(picker(page).getByRole('heading', { level: 3 })).toHaveCount(0); await picker(page).getByRole('listitem').first().getByRole('button').click(); await button(page, 'Listo').click();
  await expect(card(page, 'Press de banca')).toContainText('3 series60 kg × 10, 9 · 62,5 kg × 8'); await expect(card(page, 'Dominadas')).toContainText('3 series10, 10, 10 repeticiones'); await shot(page, info, '82-preparar');
  // La ficha es la misma que en el gimnasio, pero sin nada que marcar.
  await card(page, 'Press de banca').getByRole('button').click(); const sheet = page.getByRole('dialog', { name: 'Press de banca con barra' }); await expect(sheet).toContainText('Última vez: 60 kg × 10, 9 · 62,5 kg × 8'); await expect(sheet.getByRole('button', { name: /Marcar/ })).toHaveCount(0); await sheet.getByRole('button', { name: 'Serie 3' }).click(); await sheet.getByRole('button', { name: 'Más peso' }).click(); await sheet.getByRole('button', { name: 'Añadir una serie' }).click(); await shot(page, info, '83-preparar-ficha'); await sheet.getByRole('button', { name: 'Listo' }).click();
  await expect(card(page, 'Press de banca')).toContainText('4 series60 kg × 10, 9 · 65 kg × 8, 8'); const [t, i, s] = await dump(page, 'template', 'titem', 'session'); expect(t.map((x) => x['name'])).toEqual(['Sesión 1']); expect(i.find((x) => x['exercise'] === BENCH)!['plan']).toBe('60000:10:;60000:9:;65000:8:;65000:8:'); expect(s).toHaveLength(2);
  await bigText(page); await fits(page); await uncut(page); expect(errors).toEqual([]);
});

test('T13-C4 · solo dice «lista sin conexión» cuando tiene todas sus imágenes', async ({ page }, info) => {
  await enter(page); const jpeg = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; c.getContext('2d')!.fillRect(0, 0, 60, 40); return c.toDataURL('image/jpeg').split(',')[1]; }), 'base64');
  let left = 2, up = true; const seen: string[] = []; await page.exposeFunction('note', (t: string) => { seen.push(t); });
  await page.route('**/api/**', (r) => { if (!up) return r.abort(); if (!r.request().url().includes('/api/photos/c-')) return r.continue(); if (r.request().url().includes('c-plank')) return r.fulfill({ status: 404, json: {} }); if (--left < 0) { up = false; return r.abort(); } return r.fulfill({ contentType: 'image/jpeg', body: jpeg }); });
  await page.goto('/preparar'); await page.evaluate(() => new MutationObserver(() => { const t = document.querySelector('offline-badge')?.textContent?.trim(); if (t) (window as any).note(t); }).observe(document.body, { subtree: true, childList: true, characterData: true }));
  await button(page, 'Nueva sesión').click(); left = 0; up = false; await add(page, 'press militar', 'sentadilla con barra', 'dominadas', 'curl con barra', 'plancha'); await expect(badge(page)).toContainText('se descargarán con conexión'); await expect(badge(page)).toContainText('Faltan 5 imágenes');
  // Vuelve la red y se corta otra vez a mitad de la descarga.
  const back = () => page.evaluate(() => dispatchEvent(new Event('online'))); left = 2; up = true; await back(); await expect(badge(page)).toContainText(/Faltan? \d imágenes: se descargarán|Descargando imágenes: 2 de [45]/); await expect.poll(() => up).toBe(false); await back(); await expect(badge(page)).toContainText('se descargarán con conexión'); await page.waitForTimeout(500); expect(seen.filter((t) => t.includes('Lista'))).toEqual([]); await shot(page, info, '84-faltan-imagenes');
  left = 99; up = true; await back(); await expect(badge(page)).toHaveText('Lista sin conexión'); await shot(page, info, '85-lista-sin-conexion'); up = false; await page.goto('/'); await expect(badge(page)).toHaveText('Lista sin conexión'); await button(page, /^Sesión 1/).click();
  await expect(page.locator('session-card')).toHaveCount(5); await expect(page.locator('session-card img')).toHaveCount(4); await expect(card(page, 'Plancha').locator('body-figure')).toBeVisible(); expect(await page.locator('session-card img').evaluateAll((l) => l.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
});

test('T13-C5 · lo preparado en el ordenador se empieza en el móvil', async ({ page, browser }, info) => {
  const account = await enter(page), phone = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await enter(phone, account);
  await prepare(page, 'Empuje', 'press de banca con barra', 'press militar', 'plancha'); await button(page, 'Ordenar').click(); await button(page, 'Subir Plancha').click(); await button(page, 'Hecho').click(); await card(page, 'Press militar').getByRole('button').click(); await page.getByRole('dialog').getByRole('textbox', { name: 'Peso' }).fill('32,5'); await page.getByRole('dialog').getByRole('textbox', { name: 'Peso' }).press('Enter'); await page.getByRole('dialog').getByRole('button', { name: 'Listo' }).click();
  await button(page, 'Listo').click(); await expect(page.getByRole('link', { name: /Empuje/ })).toContainText('3 ejercicios: Press de banca con barra, Plancha, Press militar'); await shot(page, info, '86-preparadas');
  await phone.goto('/'); await expect(button(phone, /^Empuje/)).toContainText('3 ejercicios'); await phone.screenshot({ path: `test-results/shots/87-inicio-preparada-${info.project.name}.png` }); await button(phone, /^Empuje/).click(); await expect(phone.locator('session-card b')).toHaveText(['Press de banca con barra', 'Plancha', 'Press militar']); await expect(card(phone, 'Press militar')).toContainText('0 de 3 series32,5 kg × 10');
  // Al terminarla, la preparada recuerda lo que se ha hecho en ella, y no sale dos veces.
  await card(phone, 'Press militar').locator('.open').click(); await phone.getByRole('dialog').getByRole('button', { name: 'Más peso' }).click(); await phone.getByRole('dialog').getByRole('button', { name: 'Marcar todas hechas' }).click(); await expect(phone.getByRole('dialog').getByRole('button', { name: 'Todas hechas' })).toBeVisible(); await phone.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click(); await button(phone, 'Terminar sesión').click(); await button(phone, 'Listo').click();
  await expect(button(phone, /^Empuje/)).toHaveCount(1); await expect(phone.getByRole('heading', { name: 'Repetir' })).toHaveCount(0); await phone.goto('/preparar'); await phone.getByRole('link', { name: /Empuje/ }).click(); await expect(card(phone, 'Press militar')).toContainText('3 series35 kg × 10, 10, 10'); await phone.context().close();
});

test('una sesión nueva no se guarda hasta que tiene algo, y borrarla se puede deshacer', async ({ page }) => {
  await page.goto('/preparar'); await serveShared(page); await button(page, 'Nueva sesión').click(); await expect(page.getByLabel('Nombre de la sesión')).toHaveValue('Sesión 1'); await page.reload(); await expect(page.getByLabel('Nombre de la sesión')).toHaveValue('Sesión 1'); await page.getByRole('link', { name: 'Volver' }).click(); await expect(page.getByText('Prepara aquí tus sesiones')).toBeVisible(); expect((await dump(page, 'template'))[0]).toEqual([]);
  await prepare(page, 'Pierna', 'sentadilla con barra', 'gemelos'); await card(page, 'Sentadilla').getByRole('button').click(); await button(page, 'Quitar ejercicio').click(); await expect(page.locator('session-card')).toHaveCount(1); await button(page, 'Deshacer').click(); await expect(page.locator('session-card')).toHaveCount(2);
  await page.getByLabel('Nombre de la sesión').fill('   '); await page.getByLabel('Nombre de la sesión').press('Enter'); await expect(page.getByLabel('Nombre de la sesión')).toHaveValue('Pierna');
  await button(page, 'Borrar sesión').click(); await expect(page.getByText('Prepara aquí tus sesiones')).toBeVisible(); await button(page, 'Deshacer').click(); await page.getByRole('link', { name: /Pierna/ }).click(); await expect(page.locator('session-card')).toHaveCount(2); await button(page, 'Empezar ahora').click(); await expect(page.getByText('0 de 2', { exact: true })).toBeVisible(); await expect(page.getByRole('timer')).toBeVisible();
  await page.goto('/preparar/no-existe'); await expect(page.getByText('Esta sesión no está en este dispositivo')).toBeVisible();
});
