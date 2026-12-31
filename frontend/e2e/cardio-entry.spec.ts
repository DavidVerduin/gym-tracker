import { expect, Page, test } from '@playwright/test';
import { enter, serveShared, synced } from './account';
import { bigText, errorsOf, fits, shot, uncut } from './helpers';
import { begin, card, dump } from './session';

/** Miércoles 17 de junio de 2026, a las ocho de la tarde, en la hora de los navegadores de prueba. */
const NOW = new Date('2026-06-17T20:00:00+02:00').getTime(), H = 3_600_000, RUN = 'c-running-treadmill', OUT = 'c-running-outdoor', BENCH = 'c-barbell-bench-press-medium-grip', FOUR = Array(4).fill('t450v10000+t150v12000').join(';');
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), field = (page: Page, name: string) => page.getByRole('textbox', { name }), type = async (page: Page, name: string, text: string) => { await field(page, name).fill(text); await field(page, name).press('Enter'); };
const at = (day: string, hour = '19:00') => new Date(`${day}T${hour}:00+02:00`).getTime();
/** Lo guardado de la última sesión: cuándo, cómo se llama y qué se hizo. */
const last = async (page: Page) => { const [s, i, sets] = await dump(page, 'session', 'item', 'set'), x = s.filter((y) => y['end']).sort((a, b) => b['start'] - a['start'])[0], items = i.filter((y) => y['session'] === x['id']); return { name: x['name'], start: x['start'], end: x['end'], sets: sets.filter((y) => items.some((z) => z['id'] === y['item'])).sort((a, b) => a['slot'] - b['slot']).map((y) => y['legs']) }; };
async function opened(page: Page) { await page.clock.setFixedTime(NOW); await page.goto('/'); await serveShared(page); }

test('T30-C1 · lo mismo que la última vez, en tres toques desde el inicio', async ({ page }, info) => {
  const errors = errorsOf(page); await opened(page); await begin(page, [[RUN, FOUR, 4]], { id: 'ses-a', name: 'Cinta', start: at('2026-06-15'), end: at('2026-06-15') + H }); await begin(page, [[OUT, 'd5000t1715', 1], [BENCH, '60000:10:', 1]], { id: 'ses-b', name: 'Mixta', start: at('2026-06-12'), end: at('2026-06-12') + H });
  await page.goto('/'); await expect(page.getByRole('link', { name: 'Apuntar cardio' })).toBeVisible(); await page.evaluate(() => { (window as any).taps = 0; addEventListener('click', () => (window as any).taps++, true); }); await shot(page, info, '180-inicio');
  await page.getByRole('link', { name: 'Apuntar cardio' }).click(); const known = page.getByRole('region', { name: 'Lo de siempre' }).getByRole('listitem'); await expect(known).toHaveText([/Correr en cinta\s*Hace 2 días · 4 × \(7:30 a 10 \+ 2:30 a 12 km\/h\)/, /Correr fuera\s*Hace 5 días · 5 km · 28:35 · 5:43 min\/km/]); await shot(page, info, '181-que-cardio');
  await known.first().getByRole('button').click(); await expect(page.getByText('Última vez: 4 × (7:30 a 10 + 2:30 a 12 km/h)')).toBeVisible(); await shot(page, info, '182-apuntar-cardio'); await button(page, 'Guardar').click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); expect(await page.evaluate(() => (window as any).taps)).toBe(3);
  expect(await last(page)).toEqual({ name: 'Correr en cinta', start: NOW - 40 * 60_000, end: NOW, sets: FOUR.split(';') }); await expect(page.getByRole('region', { name: 'La sesión' })).toContainText(/Duración40 min\s*Ejercicios1\s*Cardio40:00\s*Distancia7 km/); await button(page, 'Listo').click(); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); expect(errors).toEqual([]);
});

test('T30-C2 · se guarda terminado, hoy si no se dice otra cosa, y con lo que duró si se sabe', async ({ page }, info) => {
  const errors = errorsOf(page); await opened(page); await page.goto('/cardio'); await expect(page.getByRole('heading', { name: '¿Qué has hecho?' })).toBeVisible(); await expect(page.getByText('35 ejercicios')).toBeVisible(); await expect(page.getByLabel('Músculo')).toHaveCount(0); await page.getByRole('searchbox').fill('correr fuera'); await page.getByRole('listitem').first().getByRole('button').click();
  // Hoy, con todo.
  await expect(page.getByText('Hoy, recién hecho')).toBeVisible(); await expect(button(page, 'Pon la distancia o el tiempo')).toBeDisabled(); await type(page, 'Distancia', '6'); await type(page, 'Tiempo', '33'); await expect(field(page, 'Ritmo')).toHaveValue('5:30'); await button(page, 'Guardar').click(); await expect(page.getByText('Miércoles, 17 de junio, de 19:27 a 20:00')).toBeVisible(); expect(await last(page)).toEqual({ name: 'Correr fuera', start: NOW - 33 * 60_000, end: NOW, sets: ['d6000t1980'] });
  // Ayer, y dura lo que dice el cardio.
  await page.goto(`/cardio/${OUT}`); await expect(field(page, 'Distancia')).toHaveValue('6'); await page.getByText('Cambiar').click(); await page.getByLabel('Día').fill('2026-06-16'); await page.getByLabel('Hora').fill('08:15'); await page.getByLabel('Hora').blur(); await type(page, 'Tiempo', '30'); await expect(page.locator('summary')).toContainText('Martes, 16 de junio, de 08:15 a 08:45'); await shot(page, info, '183-ayer');
  // Una fecha que no ha llegado no se guarda.
  await page.getByLabel('Día').fill('2026-06-18'); await page.getByLabel('Día').blur(); await expect(page.getByRole('alert')).toHaveText('Ese momento aún no ha llegado'); await button(page, 'Guardar').click(); await expect(page.getByLabel('Día')).toBeFocused(); expect((await dump(page, 'session'))[0]).toHaveLength(1); await page.getByLabel('Día').fill('2026-06-16'); await page.getByLabel('Día').blur(); await button(page, 'Guardar').click(); await expect(page.getByText('Martes, 16 de junio, de 08:15 a 08:45')).toBeVisible();
  // Sin tiempo no se inventa: solo la distancia.
  await page.goto('/cardio/c-walking-treadmill'); await type(page, 'Distancia', '5'); await button(page, 'Guardar').click(); await expect(page.getByText('Miércoles, 17 de junio, a las 20:00')).toBeVisible(); await expect(page.getByRole('region', { name: 'La sesión' })).not.toContainText('Duración'); await expect(page.getByRole('region', { name: 'La sesión' })).toContainText('5 km'); expect(errors).toEqual([]);
});

test('T30-C3 · con una sesión en marcha, ni la toca ni toca el cronómetro, y no enseña la música', async ({ page }) => {
  const errors = errorsOf(page); await opened(page); await begin(page, [[BENCH, '60000:10:;60000:10:', 1], [RUN, 'd3000t1200']]); const before = await dump(page, 'session', 'item', 'set'); await page.goto('/sesiones'); await page.getByRole('link', { name: 'Apuntar cardio' }).click(); await page.getByRole('searchbox').fill('correr en cinta'); await page.getByRole('listitem').first().getByRole('button').click();
  for (const x of ['ui-clock', 'ui-music']) await expect(page.locator(x)).toHaveCount(0); await expect(field(page, 'Distancia')).toHaveValue(''); await type(page, 'Distancia', '4'); await type(page, 'Velocidad', '8'); await button(page, 'Guardar').click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible();
  const after = await dump(page, 'session', 'item', 'set'); for (const [k, l] of before.entries()) for (const x of l) expect(after[k].find((y) => y['id'] === x['id'])).toEqual(x); expect(after.map((l) => l.length)).toEqual(before.map((l) => l.length + 1)); await page.goto('/'); await expect(card(page, 'Press de banca')).toContainText('1 de 2 series'); await expect(card(page, 'Correr en cinta')).toContainText('3 km'); await expect(page.getByRole('button', { name: 'Iniciar', exact: true })).toBeVisible(); expect(errors).toEqual([]);
});

test('T30-C4 · se corrige, se cambia de día y se borra como cualquier otra sesión', async ({ page }) => {
  const errors = errorsOf(page); await opened(page); await page.goto(`/cardio/${RUN}`); await button(page, 'Por intervalos').click(); await expect(field(page, 'Vueltas')).toBeVisible(); await type(page, 'Tiempo', '3'); await type(page, 'Velocidad', '12');
  // Si se sale sin guardar, lo escrito espera.
  await page.goto('/'); await page.goto(`/cardio/${RUN}`); await expect(field(page, 'Tiempo')).toHaveValue('3:00'); await button(page, /^Tramo 2/).click(); await expect(button(page, /^Tramo 2/)).toHaveAttribute('aria-expanded', 'true'); await type(page, 'Tiempo', '2'); await button(page, 'Guardar').click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); expect((await last(page)).sets).toEqual(Array(4).fill('t180v12000+t120'));
  await page.goto(`/cardio/${RUN}`); await expect(button(page, /^Tramo 2/)).toContainText('2:00'); await page.goto('/sesiones'); await page.getByRole('link', { name: /Correr en cinta/ }).click();
  // Una vuelta, desde el resumen.
  await page.getByRole('link', { name: 'Corregir' }).click(); await card(page, 'Correr en cinta').locator('.open').click(); const sheet = page.getByRole('dialog'); await sheet.getByRole('button', { name: /^Vuelta 4/ }).click(); await sheet.getByRole('button', { name: 'Quitar vuelta' }).click(); await sheet.getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, 'Correr en cinta')).toContainText('3 de 3 vueltas · 15:00');
  await page.getByText('Cambiar', { exact: true }).click(); await page.getByLabel('Día').fill('2026-06-10'); await page.getByLabel('Día').blur(); await button(page, 'Listo').click(); await expect(page.getByText(/^Miércoles, 10 de junio, de 19:40 a 20:00/)).toBeVisible(); expect((await last(page)).sets).toHaveLength(3);
  await button(page, 'Borrar sesión').click(); await expect(page.getByText('Aquí saldrán las sesiones')).toBeVisible(); expect((await dump(page, 'session', 'item', 'set')).map((l) => l.length)).toEqual([0, 0, 0]); await button(page, 'Deshacer').click(); await expect(page.getByRole('link', { name: /Correr en cinta/ })).toBeVisible(); expect(errors).toEqual([]);
});

test('T30-C5 · sin conexión se guarda igual, y llega al otro dispositivo al recuperarla', async ({ page, context, browser }) => {
  const who = await enter(page), other = await (await browser.newContext()).newPage(); await enter(other, who); await page.getByRole('link', { name: 'Volver' }).click(); await page.goto('/cardio'); await expect(page.getByText('35 ejercicios')).toBeVisible(); await context.setOffline(true); await page.getByRole('searchbox').fill('eliptica'); await page.getByRole('listitem').first().getByRole('button').click(); await type(page, 'Tiempo', '25'); await type(page, 'Nivel', '8'); await button(page, 'Guardar').click(); await expect(page.getByText('25:00 · nivel 8')).toBeVisible();
  await context.setOffline(false); await synced(page); await other.goto('/sesiones'); await other.getByRole('link', { name: /Elíptica/ }).click(); await expect(other.getByText('25:00 · nivel 8')).toBeVisible(); await other.goto('/cardio'); await expect(other.getByRole('region', { name: 'Lo de siempre' })).toContainText('Hoy · 25:00 · nivel 8'); await other.context().close();
});

test('T30-C6 · cabe en un móvil pequeño, y se usa con teclado y con el texto al doble', async ({ page }, info) => {
  const errors = errorsOf(page); await page.setViewportSize({ width: 360, height: 640 }); await opened(page); await begin(page, [[RUN, FOUR, 4]], { id: 'ses-a', name: 'Cinta', start: at('2026-06-15'), end: at('2026-06-15') + H }); await page.goto(`/cardio/${RUN}`); const save = button(page, 'Guardar'); await expect(save).toBeInViewport({ ratio: 1 }); await shot(page, info, '184-pequeno');
  if (info.project.name !== 'webkit') { // Safari no pasa por los botones con el tabulador salvo que se active
    const here = () => page.evaluate(() => { const e = document.activeElement!; return (e.getAttribute('aria-label') ?? (e as HTMLInputElement).labels?.[0]?.textContent ?? e.textContent ?? '').replace(/\s+/g, ' ').trim(); }), to = async (name: RegExp) => { for (let i = 0; i < 40; i++) { if (name.test(await here())) return; await page.keyboard.press('Tab'); } throw new Error(`no se llega a ${name}: ${await here()}`); };
    await to(/^De seguido/); await page.keyboard.press('Enter'); await expect(field(page, 'Distancia')).toBeVisible(); await to(/^Distancia/); await page.keyboard.type('5'); await page.keyboard.press('Enter'); await expect(save).toBeEnabled(); await to(/^Guardar/); await page.keyboard.press('Enter'); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); expect((await last(page)).sets).toEqual(['d5000']); await page.goto(`/cardio/${RUN}`);
  }
  await bigText(page); await fits(page, 'ficha con texto al doble'); await uncut(page, 'ficha con texto al doble'); await page.goto('/cardio'); await bigText(page); await fits(page, 'lista con texto al doble'); await uncut(page, 'lista con texto al doble'); expect(errors).toEqual([]);
});
