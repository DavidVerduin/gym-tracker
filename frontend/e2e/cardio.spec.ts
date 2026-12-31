import { expect, Page, test } from '@playwright/test';
import { enter, run, serveShared, session, sessions, synced } from './account';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { accept, begin, card, dump } from './session';

const RUN = 'c-running-treadmill', WALK = 'c-walking-treadmill', BENCH = 'c-barbell-bench-press-medium-grip', LAP = 't450v10000+t150v12000', FOUR = Array(4).fill(LAP).join(';');
const sheet = (page: Page) => page.getByRole('dialog'), field = (page: Page, name: string) => sheet(page).getByRole('textbox', { name });
const open = async (page: Page, name: string) => { await card(page, name).locator('.open').click(); await expect(sheet(page)).toBeVisible(); };
const type = async (page: Page, name: string, text: string) => { await field(page, name).fill(text); await field(page, name).press('Enter'); };
/** Pasa a intervalos y espera a que la ficha haya cambiado: escribir antes sería hacerlo en la de seguido. */
const intervals = async (page: Page) => { await sheet(page).getByRole('button', { name: 'Por intervalos' }).click(); await expect(field(page, 'Vueltas')).toBeVisible(); };
/** Despliega un tramo y espera a que se vea lo suyo. */
const leg = async (page: Page, n: number) => { const b = sheet(page).getByRole('button', { name: new RegExp(`^Tramo ${n}`) }); await b.click(); await expect(b).toHaveAttribute('aria-expanded', 'true'); };
/** Lo que hay en cada vuelta: «✓» si está hecha. */
const laps = async (page: Page, i = 0) => { const [items, sets] = await dump(page, 'item', 'set'), it = items.find((x) => x['id'] === `ses1-i${i}`)!, done = sets.filter((s) => s['item'] === it['id']); return (it['plan'] as string).split(';').map((p, k) => { const s = done.find((x) => x['slot'] === k); return s ? `✓${s['legs']}` : p; }); };

test('T28-C7 · si la app es más nueva que el servidor espera sin perder nada, y si es más antigua pide actualizarse', async ({ page, browser }, info) => {
  await serveShared(page); const who = await enter(page), badge = page.locator('sync-badge'); let shift = 1;
  // El servidor es el de verdad: lo que cambia es la versión que dice tener la app.
  await page.route('**/api/sync', async (r) => { const body = r.request().postDataJSON(); await r.continue({ postData: JSON.stringify({ ...body, protocol: body.protocol + shift }) }); });
  await run(page, [session('Sin subir')]); await page.goto('/'); await expect(badge).toHaveText('El servidor está por actualizar · 1 por subir'); await shot(page, info, '150-servidor-antiguo');
  await badge.getByRole('button').click(); await expect(page.getByText('Falta 1 cambio por subir. El servidor tiene una versión anterior a la de esta app.')).toBeVisible(); await expect(page.getByRole('heading', { name: 'Cambios que el servidor no ha aceptado' })).toHaveCount(0);
  shift = -1; await page.goto('/'); await expect(badge).toHaveText('Actualiza la app · 1 por subir'); expect(await sessions(page)).toEqual(['Sin subir']);
  // En cuanto se entienden, sube lo que estaba esperando y llega al otro dispositivo.
  shift = 0; await page.goto('/cuenta'); await expect(page.getByText('Todo está subido')).toBeVisible(); const other = await (await browser.newContext()).newPage(); await serveShared(other); await enter(other, who); expect(await sessions(other)).toEqual(['Sin subir']); await other.context().close();
});

const KINDS: [string, string, string[]][] = [
  ['c-running-treadmill', 'cinta', ['Distancia', 'Tiempo', 'Velocidad', 'Inclinación']], ['c-trail-running-walking', 'fuera', ['Distancia', 'Tiempo', 'Ritmo', 'Desnivel']], ['c-bicycling', 'bici', ['Distancia', 'Tiempo', 'Velocidad', 'Desnivel']], ['c-bicycling-stationary', 'estatica', ['Tiempo', 'Distancia', 'Nivel']], ['c-elliptical-trainer', 'eliptica', ['Tiempo', 'Distancia', 'Nivel']],
  ['c-rowing-stationary', 'remo', ['Distancia', 'Tiempo', 'Ritmo', 'Nivel']], ['c-stairmaster', 'escaladora', ['Tiempo', 'Nivel']],
];
test('T29-C1 · cada tipo de cardio pide solo lo suyo', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await begin(page, KINDS.map(([x]) => [x, '_']));
  for (const [i, [, name, fields]] of KINDS.entries()) {
    await page.locator('session-card .open').nth(i).click(); await expect(sheet(page).getByRole('button', { name: 'De seguido' })).toHaveAttribute('aria-pressed', 'true'); await expect(sheet(page).locator('ui-stepper label')).toHaveText(fields.map((f) => new RegExp(`^${f}`)));
    await expect(sheet(page).getByRole('button', { name: 'Pon la distancia o el tiempo' })).toBeDisabled(); if (/cinta|remo|escaladora/.test(name)) await shot(page, info, `160-${name}`); else await fits(page, name); await sheet(page).getByRole('button', { name: 'Cerrar' }).click();
  }
  // Cada uno con su unidad: fuera se corre en minutos por kilómetro y el remo se mide cada 500 m.
  await page.locator('session-card .open').nth(1).click(); await type(page, 'Distancia', '5'); await type(page, 'Tiempo', '28:35'); await expect(field(page, 'Ritmo')).toHaveValue('5:43'); await expect(sheet(page).locator('ui-stepper').nth(2)).toContainText('min por km, sale solo'); await sheet(page).getByRole('button', { name: 'Cerrar' }).click();
  await page.locator('session-card .open').nth(5).click(); await type(page, 'Distancia', '2000'); await type(page, 'Tiempo', '8'); await expect(field(page, 'Ritmo')).toHaveValue('2:00'); await expect(sheet(page).locator('ui-stepper').nth(2)).toContainText('min por 500 m, sale solo'); expect(errors).toEqual([]);
});

test('T29-C2 · de seguido, con dos datos el tercero sale solo y se distingue; la distancia escrita nunca cambia sola', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await begin(page, [[WALK, '_']]); await open(page, 'Andar en cinta'); const auto = async () => (await sheet(page).locator('ui-stepper').filter({ hasText: 'sale solo' }).locator('label').allTextContents()).map((x) => x.replace(/(km|minutos).*/, '')), all = async () => [await field(page, 'Distancia').inputValue(), await field(page, 'Tiempo').inputValue(), await field(page, 'Velocidad').inputValue(), ...await auto()];
  const is = (...want: string[]) => expect.poll(all).toEqual(want), clear = async () => { for (const n of ['Distancia', 'Tiempo', 'Velocidad']) if (!(await auto()).includes(n)) await type(page, n, ''); await is('', '', ''); };
  // Con un dato basta.
  await type(page, 'Distancia', '5'); await is('5', '', ''); await expect(sheet(page).getByRole('button', { name: 'Marcar como hecho' })).toBeEnabled(); await expect(sheet(page).locator('ui-stepper').filter({ hasText: 'sale solo' })).toHaveCount(0);
  await type(page, 'Tiempo', '60'); await is('5', '1:00:00', '5', 'Velocidad'); await shot(page, info, '165-sale-solo'); expect(await laps(page)).toEqual(['d5000t3600']);
  // Al escribir el que salía solo, cambia el tiempo: la distancia es lo que se ha andado.
  await type(page, 'Velocidad', '6'); await is('5', '50:00', '6', 'Tiempo'); await type(page, 'Tiempo', '40'); await is('5', '40:00', '7,5', 'Velocidad'); await type(page, 'Tiempo', ''); await is('5', '', ''); await clear();
  await type(page, 'Tiempo', '30'); await type(page, 'Velocidad', '6'); await is('3', '30:00', '6', 'Distancia'); await type(page, 'Distancia', '4'); await is('4', '40:00', '6', 'Tiempo'); await clear();
  await type(page, 'Velocidad', '5'); await type(page, 'Distancia', '2,5'); await is('2,5', '30:00', '5', 'Tiempo'); await type(page, 'Distancia', ''); await is('', '', '5'); await type(page, 'Tiempo', '7,5'); await is('0,625', '7:30', '5', 'Distancia');
  // Los botones parten de lo que se ve, y lo que no se entiende no borra nada.
  await sheet(page).getByRole('button', { name: 'Más tiempo' }).click(); await is('0,667', '8:00', '5', 'Distancia'); for (const x of ['abc', '-5', '1:75']) await type(page, 'Tiempo', x); await is('0,667', '8:00', '5', 'Distancia');
  await type(page, 'Inclinación', '2,5'); await expect.poll(() => laps(page)).toEqual(['t480v5000i25']); await sheet(page).getByRole('button', { name: 'Marcar como hecho' }).click(); await expect(sheet(page).getByRole('button', { name: 'Hecho', exact: true })).toBeVisible(); expect(await laps(page)).toEqual(['✓t480v5000i25']); await sheet(page).getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, 'Andar en cinta')).toContainText('Hecho, de seguido'); expect(errors).toEqual([]);
});

test('T29-C3 · «4 × (7:30 a 10 + 2:30 a 12)» desde cero, con el total a la vista, y se corrige una vuelta sin tocar las demás', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await begin(page, [[RUN, '_']]); await open(page, 'Correr en cinta'); await intervals(page); expect(await laps(page)).toEqual(Array(4).fill('_+_')); await shot(page, info, '161-intervalos-en-blanco');
  await type(page, 'Tiempo', '7:30'); await type(page, 'Velocidad', '10'); await expect(field(page, 'Distancia')).toHaveValue('1,25'); await leg(page, 2); await type(page, 'Tiempo', '2:30'); await type(page, 'Velocidad', '12');
  await expect.poll(() => laps(page)).toEqual(Array(4).fill(LAP)); await expect(sheet(page).locator('dl')).toHaveText(/40:00\s*en total\s*7\s*km\s*10,5\s*km\/h de media/); await shot(page, info, '162-intervalos');
  await sheet(page).getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, 'Correr en cinta')).toContainText('0 de 4 vueltas · 40:00 · 7 km'); await page.getByRole('button', { name: '+1 vuelta de Correr en cinta' }).click(); await expect.poll(() => laps(page)).toEqual([`✓${LAP}`, LAP, LAP, LAP]); await shot(page, info, '163-intervalos-lista');
  await open(page, 'Correr en cinta'); await sheet(page).getByRole('button', { name: /^Vuelta 2/ }).click(); await leg(page, 2); await type(page, 'Velocidad', '13'); await expect.poll(() => laps(page)).toEqual([`✓${LAP}`, 't450v10000+t150v13000', LAP, LAP]); await sheet(page).getByRole('button', { name: 'Marcar vuelta 2 hecha' }).click(); await expect.poll(() => laps(page)).toEqual([`✓${LAP}`, '✓t450v10000+t150v13000', LAP, LAP]); await shot(page, info, '164-una-vuelta');
  await sheet(page).getByRole('button', { name: 'Todas', exact: true }).click(); await expect(sheet(page).getByRole('button', { name: /^Tramo 2/ })).toContainText('Distinto en cada vuelta'); expect(errors).toEqual([]);
});

test('si se piden más o menos vueltas de las que caben, la casilla enseña las que quedan', async ({ page }) => {
  await page.goto('/'); await begin(page, [[RUN, '_;_']]); await open(page, 'Correr en cinta'); const n = field(page, 'Vueltas');
  await type(page, 'Vueltas', '1'); await expect(n).toHaveValue('2'); await type(page, 'Vueltas', '99'); await expect(n).toHaveValue('30'); await expect.poll(async () => (await laps(page)).length).toBe(30);
  // Las hechas no se quitan desde aquí.
  await type(page, 'Vueltas', '4'); await type(page, 'Tiempo', '5'); await expect.poll(() => laps(page)).toEqual(Array(4).fill('t300')); await sheet(page).getByRole('button', { name: 'Marcar todas', exact: false }).click(); await expect.poll(() => laps(page)).toEqual(Array(4).fill('✓t300')); await type(page, 'Vueltas', '3'); await expect(n).toHaveValue('4'); expect(await laps(page)).toEqual(Array(4).fill('✓t300'));
});

test('T29-C4 · en la lista es un ejercicio más: «+1», borde, orden, salto al siguiente y «Deshacer»', async ({ page }, info) => {
  const errors = errorsOf(page), names = () => page.locator('session-card h3, session-card b').allTextContents(); await page.goto('/'); await begin(page, [[BENCH, '60000:10:;60000:10:', 1], ['c-plank', '::45'], [RUN, `${LAP};${LAP}`], ['c-pullups', ':8:'], [WALK, 'd5000t3600i10']]);
  const mill = card(page, 'Correr en cinta'), walk = card(page, 'Andar en cinta'); await expect(mill).toContainText('0 de 2 vueltas · 20:00 · 3,5 km'); await expect(mill).toContainText('2 × (7:30 a 10 + 2:30 a 12 km/h)'); await expect(walk).toContainText('De seguido'); await expect(walk).toContainText('5 km · 1:00:00 · 5 km/h · al 1 %'); await shot(page, info, '166-mezclada');
  // Al empezarlo se pone detrás del último terminado, como las pesas.
  await page.getByRole('button', { name: /^\+1 serie de Press de banca/ }).click(); await expect(card(page, 'Press de banca')).toContainText('2 de 2'); await page.waitForTimeout(600); await page.getByRole('button', { name: '+1 vuelta de Correr en cinta' }).click(); await expect(mill).toContainText('1 de 2 vueltas'); await expect.poll(async () => (await names()).join()).toMatch(/Press de banca[^,]*,Correr en cinta/);
  await expect(page.locator('ui-toasts')).toContainText('Correr en cinta, vuelta 1: 7:30 a 10 + 2:30 a 12 km/h'); await page.getByRole('button', { name: 'Deshacer' }).click(); await expect(mill).toContainText('0 de 2 vueltas'); await page.waitForTimeout(600);
  for (const n of [1, 2]) { await page.getByRole('button', { name: '+1 vuelta de Correr en cinta' }).click(); await expect(mill).toContainText(`${n} de 2 vueltas`); await page.waitForTimeout(600); } await expect(page.getByRole('button', { name: '+1 vuelta de Correr en cinta' })).toHaveCount(0);
  await page.getByRole('button', { name: '+1: apuntar Andar en cinta' }).click(); await expect(walk).toContainText('Hecho, de seguido'); expect(await laps(page, 4)).toEqual(['✓d5000t3600i10']); await expect(page.locator('session-page, page-session').first()).toContainText('3 de 5'); await shot(page, info, '167-mezclada-hecha'); expect(errors).toEqual([]);
});

test('T29-C5 · al repetirlo sale como la última vez, con su forma y sus datos, también en preparadas y grupos', async ({ page }, info) => {
  const errors = errorsOf(page), H = 3_600_000, now = Date.now(), add = async () => { await page.getByRole('button', { name: 'Añadir ejercicio' }).click(); const d = page.getByRole('dialog', { name: 'Añadir ejercicios' }); await d.getByRole('searchbox').fill('correr en cinta'); await d.getByRole('listitem').first().getByRole('button').click(); await d.getByRole('button', { name: 'Listo' }).click(); };
  await page.goto('/'); await begin(page, [[RUN, 'd5000t1800i10', 1]], { id: 'ses-a', start: now - 200 * H, end: now - 199 * H }); await begin(page, [[RUN, FOUR, 4]], { id: 'ses-b', start: now - 100 * H, end: now - 99 * H }); await begin(page, [[RUN, 'd6000t2100', 1]], { id: 'ses-c', start: now - 50 * H, end: now - 49 * H });
  await begin(page, [['c-plank', '::45']]); await add(); await expect(card(page, 'Correr en cinta')).toContainText('6 km · 35:00'); await open(page, 'Correr en cinta'); await expect(sheet(page)).toContainText('Última vez: 6 km · 35:00 · 10,3 km/h');
  // La otra forma vuelve como se hizo la última vez que tocó, y se puede ir y volver sin perder lo escrito.
  await sheet(page).getByRole('button', { name: 'Por intervalos' }).click(); await expect(sheet(page).getByRole('textbox', { name: 'Vueltas' })).toHaveValue('4'); await expect(sheet(page).getByRole('button', { name: /^Tramo 1/ })).toContainText('7:30 a 10 km/h'); await expect(sheet(page).getByRole('button', { name: /^Tramo 2/ })).toContainText('2:30 a 12 km/h');
  await sheet(page).getByRole('button', { name: 'Más vueltas' }).click(); await sheet(page).getByRole('button', { name: 'De seguido' }).click(); await expect(field(page, 'Distancia')).toHaveValue('6'); await sheet(page).getByRole('button', { name: 'Por intervalos' }).click(); await expect(sheet(page).getByRole('textbox', { name: 'Vueltas' })).toHaveValue('5');
  await sheet(page).getByRole('button', { name: 'Histórico' }).click(); await expect(sheet(page).getByRole('list', { name: 'Últimas sesiones' }).getByRole('listitem').locator('b')).toHaveText([/^6 km · 35:00/, /^4 × \(7:30 a 10 \+ 2:30 a 12 km\/h\)$/, /^5 km · 30:00 · 10 km\/h · al 1 %$/]); await shot(page, info, '168-historico'); await sheet(page).getByRole('button', { name: 'Histórico' }).click();
  await sheet(page).getByRole('button', { name: 'Marcar todas las vueltas' }).click(); await sheet(page).getByRole('button', { name: 'Cerrar' }).click(); await page.getByRole('button', { name: 'Terminar sesión' }).click(); await expect(page.getByRole('region', { name: 'La sesión' })).toContainText(/Cardio50:00\s*Distancia8,75 km/); await expect(page.getByRole('region', { name: 'La sesión' })).not.toContainText('Series'); await page.getByRole('button', { name: 'Listo' }).click();
  // En una preparada, y al empezarla desde su grupo.
  await page.goto('/preparar'); await page.getByRole('button', { name: 'Nuevo grupo' }).click(); await page.getByRole('button', { name: 'Añadir sesión' }).click(); await page.getByRole('dialog').getByRole('button', { name: /^Nueva/ }).click(); await add(); await expect(card(page, 'Correr en cinta')).toContainText('5 vueltas · 50:00'); await expect(card(page, 'Correr en cinta')).toContainText('5 × (7:30 a 10 + 2:30 a 12 km/h)'); await shot(page, info, '169-preparada');
  await card(page, 'Correr en cinta').getByRole('button').first().click(); await sheet(page).getByRole('button', { name: 'Menos vueltas' }).click(); await expect(sheet(page).getByRole('button', { name: /Marcar/ })).toHaveCount(0); await sheet(page).getByRole('button', { name: 'Listo' }).click(); await accept(page);
  await page.goto('/'); await page.getByRole('region', { name: /Grupo 1/ }).getByRole('button').first().click(); await expect(card(page, 'Correr en cinta')).toContainText('0 de 4 vueltas · 40:00 · 7 km'); expect(errors).toEqual([]);
});

test('T29-C5 · los toques muy seguidos no se pierden: ni las vueltas, ni el cambio de forma', async ({ page }) => {
  await page.goto('/'); await begin(page, [[RUN, FOUR]]); await open(page, 'Correr en cinta'); const count = sheet(page).getByRole('textbox', { name: 'Vueltas' }); await expect(count).toHaveValue('4');
  /** Todos a la vez, antes de que se guarde el primero. */
  const tap = (...names: string[]) => sheet(page).evaluate((e, l) => { for (const n of l) [...e.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.innerText).trim() === n)!.click(); }, names);
  await tap('Más vueltas', 'Más vueltas', 'De seguido'); await expect(field(page, 'Distancia')).toBeVisible(); await expect(count).toHaveCount(0); await tap('Por intervalos'); await expect(count).toHaveValue('6');
  await tap('De seguido', 'Por intervalos', 'Menos vueltas'); await expect(count).toHaveValue('5');
});

test('T29-C6 · un cardio propio, con su tipo y su foto, creado sin conexión, se ve en el otro dispositivo', async ({ page, context, browser }, info) => {
  const who = await enter(page), other = await (await browser.newContext()).newPage(); await enter(other, who); await page.goto('/ejercicios'); const png = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 80; c.height = 60; const g = c.getContext('2d')!; g.fillStyle = '#c33'; g.fillRect(0, 0, 80, 60); return c.toDataURL().split(',')[1]; }), 'base64'), dialog = page.getByRole('dialog'), mine = (p: Page) => p.getByRole('listitem').filter({ hasText: 'Remo del club' });
  await context.setOffline(true); await page.getByRole('button', { name: 'Nuevo ejercicio' }).click(); await page.getByLabel('Nombre').fill('Remo del club'); await expect(page.getByLabel('Músculo principal')).toBeVisible();
  // Al elegir un cardio dejan de pedirse los músculos y el material: no pintan nada.
  await page.getByLabel('Qué se apunta').selectOption({ label: 'Cardio · Remo' }); for (const n of ['Músculo principal', 'Material']) await expect(page.getByLabel(n)).toHaveCount(0); await page.getByLabel('Elegir foto').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: png }); await expect(page.getByAltText('Foto del ejercicio')).toBeVisible(); await shot(page, info, '170-cardio-propio'); await page.getByRole('button', { name: 'Guardar' }).click(); await expect(mine(page)).toContainText('Tuyo · Cardio · Remo');
  await context.setOffline(false); await synced(page); await other.goto('/ejercicios'); await expect(mine(other).locator('img')).toBeVisible(); await other.getByLabel('Músculo', { exact: true }).selectOption({ label: 'Cardio' }); await expect(other.getByText('36 ejercicios')).toBeVisible(); await expect(mine(other)).toBeVisible();
  // Se puede cambiar de tipo, pero no convertirlo en pesas.
  await mine(other).getByRole('button').click(); await expect(other.getByRole('dialog')).toContainText('Se apuntaCardio · Remo'); await expect(other.getByRole('dialog')).not.toContainText('Trabaja'); await other.getByRole('button', { name: 'Cambiar' }).click(); const kinds = other.getByLabel('Qué se apunta').locator('option'); await expect(kinds).toHaveCount(9); expect((await kinds.allTextContents()).every((k) => k.startsWith('Cardio · '))).toBe(true); await other.getByLabel('Qué se apunta').selectOption({ label: 'Cardio · Natación' }); await other.getByRole('button', { name: 'Guardar' }).click(); await expect(mine(other)).toContainText('Cardio · Natación'); await expect(dialog).toHaveCount(0); await other.context().close();
});

test('T29-C7 · un entrenamiento entero de cardio sin tocar el cronómetro', async ({ page }) => {
  const errors = errorsOf(page), still = async () => { await expect(page.getByRole('timer')).toContainText(/^\s*00:00/); await expect(page.getByRole('button', { name: 'Iniciar', exact: true })).toBeVisible(); await expect(page.getByText(/cron[oó]metro/i).filter({ visible: true })).toHaveCount(0); };
  await page.goto('/'); await serveShared(page); await page.getByRole('button', { name: /sesión vacía|Empezar/i }).first().click(); await page.getByRole('button', { name: 'Añadir ejercicio' }).click(); const d = page.getByRole('dialog', { name: 'Añadir ejercicios' });
  for (const n of ['andar en cinta', 'bici estatica']) { await d.getByRole('searchbox').fill(n); await d.getByRole('listitem').first().getByRole('button').click(); await expect(d.getByRole('listitem').first()).toContainText('Añadido'); } await d.getByRole('button', { name: 'Listo' }).click(); await still();
  // Sin datos, «+1» no apunta a ciegas: abre la ficha y los pide.
  await page.getByRole('button', { name: '+1: apuntar Andar en cinta' }).click(); await expect(sheet(page).getByRole('button', { name: 'Pon la distancia o el tiempo' })).toBeDisabled(); await type(page, 'Distancia', '5'); await sheet(page).getByRole('button', { name: 'Marcar como hecho' }).click(); await still(); await sheet(page).getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, 'Andar en cinta')).toContainText('Hecho, de seguido5 km');
  await open(page, 'Bici estática'); await intervals(page); await type(page, 'Tiempo', '4'); await type(page, 'Nivel', '6'); await leg(page, 2); await type(page, 'Tiempo', '1'); await type(page, 'Nivel', '12'); await sheet(page).getByRole('button', { name: 'Marcar todas las vueltas' }).click(); await still(); await sheet(page).getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, 'Bici estática')).toContainText('4 de 4 vueltas · 20:00');
  await page.getByRole('button', { name: 'Terminar sesión' }).click(); await expect(page.getByRole('region', { name: 'Hecho' }).getByRole('listitem')).toHaveText([/Andar en cinta\s*5 km$/, /Bici estática\s*4 × \(4:00 a nivel 6 \+ 1:00 a nivel 12\)$/]); await expect(page.getByRole('region', { name: 'Sin hacer' })).toHaveCount(0); expect(errors).toEqual([]);
});

test('T29-C8 · ninguna pantalla falla con cardio, ni lo cuenta como series de un músculo', async ({ page }, info) => {
  test.slow(); const errors = errorsOf(page), H = 3_600_000, now = Date.now(); await page.goto('/');
  await begin(page, [[BENCH, '60000:10:', 1], [RUN, FOUR, 2], ['c-rowing-stationary', 'd2000t480', 1]], { id: 'ses-a', name: 'Mixta', start: now - 30 * H, end: now - 29 * H }); await begin(page, [[RUN, 'd5000t1800', 1], ['c-kickboard-swimming', 'd1500', 1]], { id: 'ses-b', name: 'Cardio', start: now - 80 * H, end: now - 79 * H });
  await run(page, [{ do: 'create', entity: 'program', id: 'grupo', fields: { name: 'Semana', order: 0, perWeek: 3 } }, { do: 'create', entity: 'template', id: 'prep', fields: { name: 'Prep', order: 0, program: 'grupo' } }, { do: 'create', entity: 'titem', id: 'prep-0', fields: { template: 'prep', exercise: RUN, order: 0, plan: FOUR } }, { do: 'create', entity: 'titem', id: 'prep-1', fields: { template: 'prep', exercise: WALK, order: 1, plan: 'd5000' } }]);
  const paths: [string, RegExp][] = [['/', /Prep/], ['/hecha/ses-a', /Resumen/], ['/hecha/ses-b', /Resumen/], ['/sesiones', /Mixta/], ['/sesion/ses-a', /Correr en cinta/], ['/otro-dia', /Prep/], ['/preparar', /Prep/], ['/preparar/prep', /Correr en cinta/], ['/grupo/grupo', /Prep/], ['/ejercicios', /776 ejercicios/], ['/progreso', /Correr en cinta/], [`/progreso/${RUN}`, /El tramo fuerte es/], ['/progreso/c-kickboard-swimming', /1\.500 m/], ['/analisis', /Análisis/], ['/ajustes', /Ajustes/]];
  const look = async (name: string) => { await fits(page, name); await uncut(page, name); expect(await page.locator('body').innerText(), name).not.toMatch(/NaN|undefined|\bnull\b|Infinity|\[object/); };
  for (const [path, text] of paths) { await page.goto(path); await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible(); await look(path); if (/hecha\/ses-a|progreso\/c-running|sesiones/.test(path)) await shot(page, info, `171${path.replaceAll('/', '-')}`); }
  await page.goto('/hecha/ses-a'); await expect(page.getByRole('region', { name: 'La sesión' })).toContainText(/Series1\s*Cardio28:00\s*Distancia5,5 km/); await expect(page.getByRole('region', { name: 'Sin hacer' })).toContainText('Faltaron 2 de 4 vueltas'); await page.goto('/hecha/ses-b'); await expect(page.getByRole('region', { name: 'La sesión' })).toContainText(/Cardio30:00\s*Distancia6,5 km/);
  // Ni la pierna sale trabajada ni se propone una marca de pesas en la cinta.
  await page.goto('/preparar/prep'); await expect(page.locator('week-muscles')).toContainText('Pecho 1 hecha'); await expect(page.locator('week-muscles')).not.toContainText(/(Cuádriceps|Gemelos|Femoral)[^.]{0,12}\d+ hecha/); await page.goto(`/progreso/${RUN}`); await page.getByText('Ver como tabla').click(); await expect(page.getByRole('table')).toContainText('2 × (7:30 a 10 + 2:30 a 12 km/h)');
  await page.goto('/'); await begin(page, [[RUN, FOUR], [BENCH, '60000:10:']]); await look('sesión en marcha'); await page.goto('/?anadir=1'); await look('buscador'); await page.goto('/'); await page.getByRole('button', { name: 'Ordenar' }).click(); await look('ordenar'); expect(errors).toEqual([]);
});

test('T29-C9 · con un dibujo si no hay foto, en un móvil pequeño, con teclado y con el texto al doble', async ({ page }, info) => {
  const errors = errorsOf(page); await page.setViewportSize({ width: 360, height: 640 }); await page.goto('/'); await begin(page, [[RUN, FOUR], ['c-trail-running-walking', 'd8000t3600c250'], [BENCH, '60000:10:']]); await expect(page.locator('session-card cardio-figure')).toHaveCount(2); await expect(page.locator('session-card body-figure')).toHaveCount(1); await expect(card(page, 'por el monte')).toContainText('8 km · 1:00:00 · 7:30 min/km · 250 m de desnivel');
  // Solo con el teclado, y siempre con el botón de marcar a la vista.
  await card(page, 'Correr en cinta').locator('.open').focus(); await page.keyboard.press('Enter'); await expect(sheet(page)).toBeVisible(); const go = sheet(page).getByRole('button', { name: 'Marcar todas las vueltas' }), here = () => page.evaluate(() => { const e = document.activeElement!; return (e.getAttribute('aria-label') ?? (e as HTMLInputElement).labels?.[0]?.textContent ?? e.textContent ?? '').replace(/\s+/g, ' ').trim(); }), to = async (name: RegExp) => { for (let i = 0; i < 40; i++) { if (name.test(await here())) return; await page.keyboard.press('Tab'); } throw new Error(`no se llega a ${name}: ${await here()}`); };
  await expect(go).toBeInViewport({ ratio: 1 }); await expect(sheet(page).getByRole('group', { name: 'Cómo lo has hecho' })).toBeVisible(); await expect(sheet(page).getByRole('img', { name: 'Dibujo de los intervalos: 4 × (7:30 a 10 + 2:30 a 12 km/h)' })).toBeVisible(); await fits(page); await page.screenshot({ path: `test-results/shots/172-pequeno-${info.project.name}.png` });
  // La barra de abajo tapa a medias lo que pasa por detrás al desplazar: se suelta para medir el tamaño de cada botón.
  const loose = await page.addStyleTag({ content: '.act{position:static!important}' }); await a11y(page, '172-pequeno'); await loose.evaluate((e) => (e as Element).remove());
  if (info.project.name !== 'webkit') { // Safari no pasa por los botones con el tabulador salvo que se active
    await to(/^Tramo 2/); await expect(sheet(page).getByRole('button', { name: /^Tramo 2/ })).toHaveAttribute('aria-expanded', 'false'); await page.keyboard.press('Enter'); await to(/^Velocidad/); await page.keyboard.type('12,5'); await page.keyboard.press('Enter'); await expect.poll(() => laps(page)).toEqual(Array(4).fill('t450v10000+t150v12500')); await to(/^Añadir un tramo/); await page.keyboard.press('Enter'); await expect(sheet(page).getByRole('button', { name: /^Tramo 3 Sin apuntar/ })).toHaveAttribute('aria-expanded', 'true'); await to(/^Quitar este tramo/); await page.keyboard.press('Enter'); await expect(sheet(page).getByRole('button', { name: /^Tramo 3/ })).toHaveCount(0); await expect.poll(() => laps(page)).toEqual(Array(4).fill('t450v10000+t150v12500'));
  }
  await bigText(page); await fits(page, 'ficha con texto al doble'); await uncut(page, 'ficha con texto al doble'); await sheet(page).getByRole('button', { name: 'De seguido' }).click(); await fits(page); await uncut(page); await page.keyboard.press('Escape'); await fits(page, 'lista con texto al doble'); await uncut(page, 'lista con texto al doble'); expect(errors).toEqual([]);
});
