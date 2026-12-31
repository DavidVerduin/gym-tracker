import { expect, Locator, Page, test, TestInfo } from '@playwright/test';
import { THEMES } from '@shared/src/themes.js';
import { enter, run, serveShared, session, synced } from './account';
import { errorsOf, shot } from './helpers';
import { music, native, timer } from './native';
import { begin, card, DAY, dump } from './session';

const names = (page: Page) => page.locator('session-card b').allTextContents();
const plus = (page: Page, name: string) => page.getByRole('button', { name: `+1 serie de ${name}` });
const all = ['session', 'item', 'set'];
/** A cuántos píxeles del principio de la lista queda un ejercicio. */
const top = (page: Page, what: Locator) => what.evaluate((e) => Math.round(e.closest('li')!.getBoundingClientRect().top - e.closest('ul')!.getBoundingClientRect().top));
const first = (page: Page, name: string) => expect.poll(() => top(page, card(page, name)), `${name}, el primero a la vista`).toBe(2);
const scrolled = (page: Page) => page.getByRole('list', { name: 'Ejercicios de la sesión' }).evaluate((e) => Math.round(e.scrollTop));
// Un móvil en el que la lista no cabe entera, también en las pruebas de PC.
test.beforeEach(({ page }) => page.setViewportSize({ width: 393, height: 760 }));

test('T20-C1 · encima del cronómetro solo sale un aviso, y solo si falla la sincronización', async ({ page }, info) => {
  const head = page.locator('ui-clock .top'), quiet = async (what: string) => { await expect(head, what).toHaveText(''); expect((await head.boundingBox())!.height, what).toBe(0); };
  await page.goto('/'); await begin(page, DAY); await quiet('sin cuenta'); await expect(page.locator('page-session')).not.toContainText(/\d+ min/); await shot(page, info, '140-cabecera');
  await enter(page); await synced(page); await expect(card(page, 'Sentadilla')).toBeVisible(); await quiet('al día');
  let answer: { status: number; json: object } | null = null; await page.route('**/api/sync', (r) => (answer ? r.fulfill(answer) : r.abort()));
  const open = async () => { const asked = page.waitForRequest('**/api/sync'); await page.goto('/'); await asked; await expect(card(page, 'Sentadilla')).toBeVisible(); await page.waitForTimeout(400); };
  await plus(page, 'Press de banca').click(); await expect(card(page, 'Press de banca')).toContainText('3 de 4'); await open(); await quiet('sin conexión y con algo por subir');
  for (const [status, text] of [[500, 'No se ha podido sincronizar · 1 por subir'], [426, 'Actualiza la app · 1 por subir'], [401, 'Vuelve a entrar · 1 por subir']] as const) { answer = { status, json: { error: 'No', code: 'x' } }; await open(); await expect(head).toHaveText(text); }
  await shot(page, info, '141-aviso'); await head.getByRole('button').click(); await expect(page.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible();
});

test('T20-C1 · un cambio que el servidor no acepta también avisa', async ({ page }) => {
  await serveShared(page); await enter(page);
  // El servidor contesta de verdad, pero a lo que se le envía dice que no.
  await page.route('**/api/sync', async (r) => { try { const { groups, ...body } = r.request().postDataJSON(), real = await r.fetch({ postData: { ...body, groups: [] } }), json = await real.json(); await r.fulfill({ json: { ...json, acks: groups.map((g: { group: string }) => ({ group: g.group, error: 'No vale' })) } }); } catch { /* se ha cambiado de página a medias */ } });
  await run(page, [session('Rechazada')]); await page.goto('/'); await expect(page.locator('sync-badge')).toHaveText('Hay cambios sin aceptar');
  await page.locator('sync-badge button').click(); await page.getByRole('button', { name: 'Entendido' }).click(); await expect(page.getByRole('heading', { name: 'Cambios que el servidor no ha aceptado' })).toHaveCount(0); await page.goto('/'); await expect(page.getByRole('timer')).toBeVisible(); await expect(page.locator('sync-badge')).toHaveText('');
});

test('T20-C2 · el ejercicio que se empieza pasa detrás del último terminado, y es el primero que se ve', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await begin(page, DAY); const [squat, bench, lat, press, row, curl, pull, plank] = await names(page);
  await plus(page, curl).click(); await expect.poll(() => names(page)).toEqual([squat, curl, bench, lat, press, row, pull, plank]); await first(page, curl); await expect(card(page, curl)).toContainText('1 de 3'); await shot(page, info, '142-empezado');
  // Las siguientes series no mueven nada, tampoco las de otro que ya estaba a medias.
  const at = await scrolled(page); await plus(page, curl).click(); await expect(card(page, curl)).toContainText('2 de 3'); await plus(page, bench).click(); await expect(card(page, bench)).toContainText('3 de 4'); expect((await names(page))[1]).toBe(curl); expect(await scrolled(page)).toBe(at);
  // Desde la ficha es igual, y al cerrarla ya está en su sitio.
  await card(page, plank).locator('.open').click(); const sheet = page.getByRole('dialog'); await sheet.getByRole('button', { name: 'Serie 1' }).click(); await sheet.getByRole('button', { name: 'Marcar serie 1 hecha' }).click(); await expect(sheet.getByRole('button', { name: 'Serie 1 hecha', exact: true }).last()).toBeVisible(); await sheet.getByRole('button', { name: 'Cerrar' }).click();
  await expect.poll(() => names(page)).toEqual([squat, plank, curl, bench, lat, press, row, pull]); await first(page, plank); await page.reload(); await expect.poll(() => names(page)).toEqual([squat, plank, curl, bench, lat, press, row, pull]); expect(errors).toEqual([]);
});

test('T20-C2 · sin nada terminado, el que se empieza pasa a ser el primero', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY.slice(2)); const l = await names(page); await plus(page, l[4]).click(); await expect.poll(() => names(page)).toEqual([l[4], ...l.slice(0, 4), l[5]]); await first(page, l[4]);
});

test('T20-C3 · al completar un ejercicio, la lista va al siguiente sin terminar', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY); const [, bench, lat, press, ...rest] = await names(page);
  for (const n of [3, 4]) { await plus(page, bench).click(); await expect(card(page, bench)).toContainText(`${n} de 4`); } await first(page, lat);
  const complete = async (name: string) => { await card(page, name).locator('.open').click(); await page.getByRole('button', { name: 'Marcar todas hechas' }).click(); await expect(page.getByRole('button', { name: 'Todas hechas' })).toBeVisible(); await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, name).getByRole('img', { name: 'completo' })).toBeVisible(); };
  await complete(press); await first(page, lat); expect((await names(page)).slice(1, 4)).toEqual([bench, press, lat]);
  // Sin ninguno por hacer, lo que queda es terminar.
  for (const name of [lat, ...rest]) await complete(name); await expect(page.locator('.strip')).toContainText('8 de 8'); await expect(page.getByRole('button', { name: 'Terminar sesión' })).toBeInViewport();
});

test('T20-C4 · «Deshacer» devuelve también el orden, y la lista enseña dónde ha quedado', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY); const before = await dump(page, ...all), order = await names(page);
  await plus(page, order[4]).click(); await expect.poll(async () => (await names(page))[1]).toBe(order[4]); await first(page, order[4]); await page.getByRole('button', { name: 'Deshacer' }).click(); await expect.poll(() => names(page)).toEqual(order); expect(await dump(page, ...all)).toEqual(before); await expect(card(page, order[4])).toBeInViewport({ ratio: 1 });
});

for (const wait of [0, 60, 150, 300]) test(`T20-C4 · dos toques seguidos, con ${wait} ms entre ellos, no apuntan en otro ejercicio`, async ({ page }) => {
  await page.goto('/'); await begin(page, DAY); const order = await names(page), b = plus(page, order[4]); await b.scrollIntoViewIfNeeded(); const r = (await b.boundingBox())!, x = r.x + r.width / 2, y = r.y + r.height / 2;
  await page.emulateMedia({ reducedMotion: wait === 150 ? 'reduce' : 'no-preference' }); await page.mouse.click(x, y); await page.waitForTimeout(wait); await page.mouse.click(x, y); await first(page, order[4]); await page.waitForTimeout(600);
  const [sets] = await dump(page, 'set'), fresh = sets.filter((s) => !/-s\d$/.test(s['id'])); expect(fresh.length).toBeGreaterThan(0); expect(new Set(fresh.map((s) => s['item']))).toEqual(new Set(['ses1-i4']));
});

/** Arrastra como un dedo donde hay pantalla táctil, y con el ratón donde no. */
async function drag(page: Page, info: TestInfo, at: { x: number; y: number }, dx: number) {
  const steps = Array.from({ length: 8 }, (_, i) => ({ x: at.x + (dx * (i + 1)) / 8, y: at.y + 1 }));
  if (info.project.name !== 'movil') { await page.mouse.move(at.x, at.y); await page.mouse.down(); for (const p of steps) await page.mouse.move(p.x, p.y); await page.mouse.up(); return; }
  const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); for (const p of steps) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach();
}
test('T20-C5 · un aviso se quita deslizándolo hacia cualquier lado, sin deshacer nada', async ({ page }, info) => {
  await page.goto('/'); await begin(page, DAY); const toast = page.locator('ui-toasts p'), undo = page.getByRole('button', { name: 'Deshacer' }), mid = async (l: Locator) => { const b = (await l.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }; let n = 2;
  const say = async () => { n++; await plus(page, 'Press de banca').click(); await expect(card(page, 'Press de banca')).toContainText(`${n} de 4`); await expect(toast).toHaveCount(1); await page.waitForTimeout(450); }; // recién salido aún no se puede tocar
  await say(); const rest = await mid(toast); await drag(page, info, rest, 40); await page.waitForTimeout(300); await expect(toast).toHaveCount(1); expect(Math.abs((await mid(toast)).x - rest.x)).toBeLessThan(1); // se soltó cerca: vuelve
  await drag(page, info, rest, 130); await expect(toast).toHaveCount(0, { timeout: 1500 }); await say();
  // Hacia el otro lado, y empezando en el propio botón.
  await drag(page, info, await mid(undo), -130); await expect(toast).toHaveCount(0, { timeout: 1500 }); await page.waitForTimeout(300); await expect(card(page, 'Press de banca')).toContainText('4 de 4'); expect((await dump(page, 'set'))[0]).toHaveLength(8);
});
test('un deslizamiento tan rápido que no trae movimientos también quita el aviso, aunque acabe encima de «Deshacer»', async ({ page }) => {
  await page.goto('/'); await begin(page, DAY); await plus(page, 'Press de banca').click(); const undo = page.getByRole('button', { name: 'Deshacer' }), toast = page.locator('ui-toasts p'); await expect(undo).toBeVisible();
  await undo.evaluate((b) => { const r = b.getBoundingClientRect(), at = (x: number) => ({ bubbles: true, pointerId: 7, clientX: x, clientY: r.y + 20 }); b.previousElementSibling!.dispatchEvent(new PointerEvent('pointerdown', at(r.x - 100))); b.dispatchEvent(new PointerEvent('pointerup', at(r.x + 20))); setTimeout(() => (b as HTMLElement).click(), 30); return b.previousElementSibling!.dispatchEvent(new Event('touchend', { bubbles: true, cancelable: true })); }).then((tap) => expect(tap).toBe(false)); // el móvil no lo da por un toque: caería en lo que hay detrás
  await expect(toast).toHaveCount(0, { timeout: 1500 }); await page.waitForTimeout(300); await expect(card(page, 'Press de banca')).toContainText('3 de 4');
});
test('un aviso que se empezó a deslizar se puede seguir tocando', async ({ page }, info) => {
  await page.goto('/'); await begin(page, DAY); await plus(page, 'Press de banca').click(); const undo = page.getByRole('button', { name: 'Deshacer' }); await expect(undo).toBeVisible(); await page.waitForTimeout(450); const b = (await undo.boundingBox())!;
  await drag(page, info, { x: b.x + 20, y: b.y + 20 }, 30); await undo.click(); await expect(card(page, 'Press de banca')).toContainText('2 de 4');
});

test('T20-C6 · en marcha, detrás del cronómetro se ve el mismo fondo que parado', async ({ page }, info) => {
  await page.goto('/'); await begin(page, DAY.slice(0, 2));
  for (const t of THEMES) {
    await page.evaluate((id) => localStorage.setItem('gym.tema', id), t.id); await page.reload(); await expect(card(page, 'Press de banca')).toBeVisible(); const box = (await page.locator('ui-clock section').boundingBox())!, edge = async () => (await page.screenshot({ clip: { x: 0, y: 0, width: 12, height: Math.floor(box.height) } })).toString('base64');
    const still = await edge(), color = () => page.locator('meta[name=theme-color]').getAttribute('content'); expect(await color()).toBe(t.art[2]); await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); await expect(page.getByRole('button', { name: 'Pausa' })).toBeVisible(); await page.waitForTimeout(300);
    expect(await edge(), t.name).toBe(still); expect(await color()).toBe(t.art[2]); await page.getByRole('button', { name: 'Pausa' }).click(); await page.getByRole('button', { name: 'Reiniciar' }).click(); await expect(page.getByRole('button', { name: 'Iniciar', exact: true })).toBeVisible();
  }
  await shot(page, info, '143-parado');
});

test('T20-C7 · la barra de música solo sale con una sesión en marcha', async ({ page }) => {
  await native(page, { Timer: timer, Music: music({ allowed: true, playing: true, title: 'Canción', artist: 'Grupo' }) }); await page.goto('/'); const bar = page.getByRole('region', { name: 'Música' });
  await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); await page.waitForTimeout(300); await expect(bar).toHaveCount(0); await begin(page, DAY); await expect(bar).toContainText('Canción'); await page.getByRole('button', { name: 'Terminar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); await expect(bar).toHaveCount(0); await page.getByRole('button', { name: 'Listo' }).click(); await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeVisible(); await expect(bar).toHaveCount(0);
});
