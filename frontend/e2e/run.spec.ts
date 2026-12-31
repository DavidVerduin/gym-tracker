import { expect, Page, test } from '@playwright/test';
import { clock, distText } from '@shared/src/cardio.js';
import { feed, summary, tracker } from '@shared/src/route.js';
import { THEMES } from '@shared/src/themes.js';
import { serveShared } from './account';
import { alone, fixes, phone, phoneState, press, set, walk } from './carrera';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { looking, map, maps } from './mapa';
import { orders } from './native';
import { begin, card, DAY, dump } from './session';

const OUT = 'c-running-outdoor', panel = (p: Page) => p.locator('run-panel'), button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' }), list = (p: Page) => p.getByRole('list', { name: 'Ejercicios de la sesión' });
/** Un dato de los que se ven en marcha. */
const num = (p: Page, name: string) => panel(p).locator('dl div').filter({ has: p.locator('dt', { hasText: name }) }).locator('dd');
const out = async (p: Page) => { await p.goto('/'); await button(p, 'Salir a correr').click(); await expect(map(p)).toBeVisible(); };
const go = async (p: Page) => { await button(p, 'Empezar').click(); await expect(button(p, 'Pausar')).toBeVisible(); };
/** Lo que deben dar las cuentas con los mismos puntos. */
const sums = (lines: string[], kind = 'outdoor') => { const t = tracker(kind); for (const l of lines) feed(t, l); return t; };
/** «Terminar» no hace caso justo después de pausar, por si es un doble toque. */
const end = async (p: Page) => { await button(p, 'Pausar').click(); await p.waitForTimeout(700); await button(p, 'Terminar').click(); };
const WALK = fixes({ metres: 3200 });

test('T35-C1 · al elegir correr fuera, el mapa ocupa el sitio de los ejercicios y a los demás se llega con un toque', async ({ page }, info) => {
  const errors = errorsOf(page); await maps(page); await phone(page);
  // Desde el inicio.
  await out(page); const m = (await map(page).boundingBox())!, top = (await page.locator('ui-clock').boundingBox())!, low = (await page.locator('ui-music').boundingBox())!; expect(m.y).toBeGreaterThanOrEqual(top.y + top.height - 1); expect(m.y + m.height).toBeLessThanOrEqual(low.y + 1); expect(m.height).toBeGreaterThan(180);
  await expect(list(page)).toHaveCount(0); await expect(page.getByText('Canción de prueba')).toBeVisible(); await expect(page.getByText('GPS listo, con 4 m de precisión')).toBeVisible(); await shot(page, info, '200-correr-antes');
  await button(page, 'Ejercicios').click(); await expect(list(page)).toBeVisible(); await expect(card(page, 'Correr fuera')).toBeVisible();
  // Desde una sesión, tocando su pastilla o añadiéndolo.
  await card(page, 'Correr fuera').locator('.open').click(); await expect(map(page)).toBeVisible(); await page.goBack(); await expect(list(page)).toBeVisible();
  await button(page, 'Añadir ejercicio').click(); await page.getByRole('searchbox').fill('montar en bici'); await button(page, /^Montar en bici/).click(); await expect(map(page)).toBeVisible(); await expect(panel(page).getByRole('combobox')).toHaveValue('c-bicycling'); expect(errors).toEqual([]);
});

test('T35-C1 · desde una sesión con más ejercicios, y desde una preparada', async ({ page }) => {
  await maps(page); await phone(page); await page.goto('/'); await begin(page, [...DAY.slice(0, 2), [OUT, 'd5000']]); await card(page, 'Correr fuera').locator('.open').click(); await expect(map(page)).toBeVisible(); await go(page); await walk(page, WALK.slice(0, 400));
  // Con la ruta en marcha se apunta otro ejercicio y se vuelve.
  await button(page, 'Ejercicios').click(); await card(page, 'Press de banca').getByRole('button', { name: /^\+1/ }).click(); await expect(card(page, 'Press de banca')).toContainText('3 de 4 series'); await button(page, /^Correr fuera · 1,\d\d km/).click(); await expect(map(page)).toBeVisible();
  // La sesión no se puede terminar con la ruta a medias.
  await button(page, 'Ejercicios').click(); await button(page, 'Terminar sesión').click(); await expect(page.getByText('Antes, termina la ruta')).toBeVisible(); await expect(map(page)).toBeVisible();
});

test('T35-C2 · tiempo y ruta empiezan, se paran y siguen juntos, y «Terminar» solo sale en pausa', async ({ page }) => {
  await maps(page); await phone(page, { clock: { running: true, elapsed: 754_000, at: Date.now() } }); await out(page); await expect(page.getByRole('timer')).toHaveAttribute('aria-label', /^1[23]:/); await go(page); await expect(page.getByRole('timer')).toHaveAttribute('aria-label', /^00:0/); await expect(button(page, 'Terminar')).toHaveCount(0); await expect(button(page, 'Reiniciar')).toHaveCount(0);
  await walk(page, WALK.slice(0, 300)); await button(page, 'Pausar').click(); await expect(button(page, 'Terminar')).toBeVisible(); expect((await phoneState(page)).lines.at(-1)).toBe('x');
  // Un doble toque en «Pausar» pausa y nada más: ni termina ni sigue.
  for (const side of [0.2, 0.8]) { await page.waitForTimeout(700); await button(page, 'Seguir').click(); const b = (await button(page, 'Pausar').boundingBox())!; await page.mouse.dblclick(b.x + b.width * side, b.y + b.height / 2, { delay: 40 }); await page.waitForTimeout(300); await expect(button(page, 'Terminar')).toBeVisible(); expect(await phoneState(page)).toMatchObject({ open: true, clock: { running: false } }); }
  // Lo mismo desde la notificación.
  await press(page); await expect(button(page, 'Pausar')).toBeVisible(); await expect(button(page, 'Terminar')).toHaveCount(0); await press(page); await expect(button(page, 'Seguir')).toBeVisible(); expect((await phoneState(page)).lines.filter((l) => l === 'x').length).toBe(4);
  await page.waitForTimeout(700); await button(page, 'Terminar').click(); await expect(page).toHaveURL(/\/ruta\//); expect(await phoneState(page)).toMatchObject({ id: null, open: false });
});

test('T35-C3 · los datos en marcha son los de las cuentas en cada momento', async ({ page }, info) => {
  await maps(page); await phone(page); await out(page); await go(page); const speed = (d: number) => 2.6 + 0.8 * Math.sin(d / 250), all = fixes({ metres: 2600, speed });
  for (let n = 60, was = 0; n <= all.length; was = n, n += 85) {
    await walk(page, all.slice(was, n)); const t = sums(all.slice(0, n)), secs = n - 1, near = (text: string, want: number) => { const [m, s] = text.split(':').map(Number); expect(Math.abs(m * 60 + s - want), `${text} y ${clock(want)}`).toBeLessThanOrEqual(3); };
    await expect(num(page, 'Distancia')).toHaveText(`${(Math.floor(t.dist / 10) / 100).toFixed(2).replace('.', ',')} km`); await expect(num(page, 'Subida')).toHaveText(`${Math.round(t.up)} m`);
    near((await num(page, 'min/km ahora').textContent())!, 1000 / t.speed(secs)); near((await num(page, 'min/km media').textContent())!, 1000 / t.mean(secs)); expect(Math.abs(Number((await num(page, 'km/h').last().textContent())!.replace(',', '.')) - t.speed(secs) * 3.6)).toBeLessThan(0.3);
  }
  await shot(page, info, '201-corriendo'); await button(page, 'Pausar').click(); await expect(num(page, 'min/km ahora')).toHaveText('–'); await shot(page, info, '202-en-pausa');
});

test('T35-C4 · el mapa sigue a quien corre, y si se arrastra lo suelta hasta que se pide volver', async ({ page }) => {
  await maps(page); await phone(page); await out(page); await go(page); const last = (l: string[]) => { const [, , lat, lon] = l.at(-1)!.split(' ').map(Number); return { lat, lon }; };
  const near = async (l: string[]) => expect.poll(async () => { const a = await looking(page), b = last(l); return Math.hypot(a.lat - b.lat, a.lon - b.lon); }).toBeLessThan(0.0002);
  await walk(page, WALK.slice(0, 200)); await near(WALK.slice(0, 200)); await expect(button(page, 'Volver a donde estoy')).toHaveCount(0);
  const m = (await map(page).boundingBox())!, x = m.x + m.width / 2, y = m.y + m.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 90, y - 60, { steps: 6 }); await page.mouse.up(); await expect(button(page, 'Volver a donde estoy')).toBeVisible();
  await page.waitForTimeout(800); const held = await looking(page); await walk(page, WALK.slice(200, 320)); await page.waitForTimeout(1200); expect(await looking(page)).toEqual(held); await button(page, 'Volver a donde estoy').click(); await near(WALK.slice(0, 320)); await expect(button(page, 'Volver a donde estoy')).toHaveCount(0);
});

test('T35-C5 · en cada kilómetro sale su tiempo', async ({ page }, info) => {
  await maps(page); await phone(page); await out(page); await go(page); let was = 0;
  for (const k of [1, 2, 3]) { const t = tracker('outdoor'); let n = 0; for (; Math.floor(t.dist / 1000) < k; n++) feed(t, WALK[n]); await walk(page, WALK.slice(was, n)); was = n; await expect(page.getByRole('status').filter({ hasText: `Kilómetro ${k} en 5:3` })).toBeVisible(); if (k === 2) await shot(page, info, '203-kilometro'); }
  await expect(page.getByText('Kilómetro 3 en')).toBeHidden({ timeout: 8000 });
});

test('T35-C6 · al terminar queda apuntado como si se hubiera escrito a mano', async ({ page }) => {
  const errors = errorsOf(page); await maps(page); await phone(page); await out(page); await serveShared(page); await go(page); await walk(page, WALK); await end(page); await expect(page).toHaveURL(/\/ruta\//);
  const t = sums(WALK); const r = summary(t.finish(WALK.length - 1)), [[s], [i], [x]] = await dump(page, 'session', 'item', 'set'); expect(s['end']).toBeGreaterThan(0); expect(i['plan']).toBe(x['legs']); expect(x['legs']).toMatch(new RegExp(`^d${r.dist}t\\d+c${r.up}$`)); const secs = +x['legs'].match(/t(\d+)/)[1]; /* Lo que se tarda en pausar y terminar también cuenta. */ expect(secs).toBeGreaterThanOrEqual(r.secs); expect(secs).toBeLessThanOrEqual(r.secs + 5); expect(page.url()).toContain(x['id']);
  // Se corrige como cualquier otro, y cuenta en el progreso.
  await page.goto(`/sesion/${s['id']}`); await card(page, 'Correr fuera').locator('.open').click(); const d = page.getByRole('dialog').getByRole('textbox', { name: 'Distancia' }); await expect(d).toHaveValue(String(r.dist / 1000).replace('.', ',')); await d.fill('3,3'); await d.press('Enter'); await expect.poll(async () => (await dump(page, 'set'))[0][0]['legs']).toMatch(/^d3300t/);
  await page.goto('/progreso'); await expect(page.getByText(distText(3300), { exact: false }).first()).toBeVisible(); await page.goto('/cardio'); await expect(page.getByRole('region', { name: 'Lo de siempre' })).toContainText('3,3 km'); expect(errors).toEqual([]);
});

test('T35-C7 · recargar o cerrar no pierde nada: se vuelve a la ruta donde iba', async ({ page }) => {
  await maps(page); await phone(page); await out(page);
  // Antes de empezar.
  await page.reload(); await expect(button(page, 'Empezar')).toBeVisible(); await go(page); await walk(page, WALK.slice(0, 350));
  // En marcha, y con la aplicación abierta desde cero. Mientras estaba cerrada, Android ha seguido grabando.
  const km = (n: number) => expect(num(page, 'Distancia')).toHaveText(`${(Math.floor(sums(WALK.slice(0, n)).dist / 10) / 100).toFixed(2).replace('.', ',')} km`); await km(350); await alone(page, WALK.slice(350, 700)); await page.goto('/'); await expect(map(page)).toBeVisible(); await expect(button(page, 'Pausar')).toBeVisible(); await km(700);
  // En pausa.
  await button(page, 'Pausar').click(); await page.reload(); await expect(button(page, 'Seguir')).toBeVisible(); await expect(button(page, 'Terminar')).toBeVisible(); await expect(num(page, 'Distancia')).toContainText('2,'); await page.waitForTimeout(700); await button(page, 'Seguir').click(); await walk(page, WALK.slice(700, 800)); const lines = (await phoneState(page)).lines;
  // Justo al terminar: Android ya ha parado, pero la aplicación se cierra antes de recogerla.
  await set(page, { fail: 'Route.read' }); await end(page); await expect(page.getByText('Sigue en el móvil')).toBeVisible(); await set(page, { fail: '' }); await page.goto('/'); await expect.poll(async () => (await phoneState(page)).id).toBeNull(); await serveShared(page);
  const [sets] = await dump(page, 'set'), r = summary(sums([...lines, 'x']).finish(799)); expect(sets.length).toBe(1); expect(sets[0]['legs']).toMatch(new RegExp(`^d${r.dist}t`));
  // Y si se cierra después de apuntarla y antes de decírselo a Android, no se apunta dos veces.
});

test('T35-C7 · si se cierra después de apuntarla, no se apunta dos veces', async ({ page }) => {
  await maps(page); await phone(page); await page.goto('/'); await begin(page, [...DAY.slice(0, 1), [OUT, '_']]); await card(page, 'Correr fuera').locator('.open').click(); await go(page); await walk(page, WALK.slice(0, 200)); await set(page, { fail: 'Route.clear' }); await end(page);
  await expect.poll(async () => (await dump(page, 'set'))[0].filter((s) => s['legs']).length).toBe(1); await set(page, { fail: '' }); await page.goto('/'); await expect.poll(async () => (await phoneState(page)).id).toBeNull(); expect((await dump(page, 'set'))[0].filter((s) => s['legs']).length).toBe(1);
});

test('T35-C7 · si queda una ruta sin recoger, empezar otra no la pisa', async ({ page }) => {
  await maps(page); await phone(page); await out(page); await go(page); await walk(page, WALK.slice(0, 200)); await set(page, { fail: 'Route.read' }); await end(page); await expect(page.getByText('Sigue en el móvil')).toBeVisible(); const first = (await phoneState(page)).id; await set(page, { fail: '' });
  // Sin cerrar la aplicación, se empieza otra: la primera se guarda antes.
  await go(page); await expect.poll(async () => { const { id, open } = await phoneState(page); return open && id !== first; }).toBe(true); await serveShared(page); const legs = async () => (await dump(page, 'set'))[0].flatMap((s) => (s['legs'] ? [s['legs']] : [])); expect(await legs()).toHaveLength(1);
  await walk(page, WALK.slice(0, 400)); await end(page); await expect(page).toHaveURL(/\/ruta\//); const l = await legs(); expect(l).toHaveLength(2); expect(new Set(l.map((x) => Math.round(parseInt(x.slice(1)) / 300)))).toEqual(new Set([2, 4]));
});

test('T35-C8 · sirve para todo el cardio de fuera: a pie en minutos por kilómetro, y en bici y patines en km/h', async ({ page }, info) => {
  await maps(page); await phone(page);
  for (const [id, name, speed, names] of [['c-walking-outdoor', 'Andar fuera', 1.5, ['min/km ahora', 'min/km media', 'km/h']], ['c-bicycling', 'Montar en bici', 7, ['km/h ahora', 'km/h media', 'Bajada']], ['c-skating', 'Patinar', 5, ['km/h ahora', 'km/h media', 'Bajada']]] as const) {
    await out(page); await panel(page).getByRole('combobox').selectOption(id); await go(page); await expect(panel(page).getByRole('heading')).toHaveText(name); expect((await phoneState(page)).kind).toBe(id === 'c-walking-outdoor' ? 'outdoor' : id === 'c-bicycling' ? 'cycling' : 'skating');
    const l = fixes({ metres: 900, speed: () => speed }); await walk(page, l); await expect(panel(page).locator('dt')).toHaveText(['Distancia', 'Subida', ...names]); await expect(num(page, names[1])).toHaveText(id === 'c-walking-outdoor' ? /^11:0\d|10:5\d$/ : new RegExp(`^${Math.floor(speed * 3.6)},\\d$`)); if (id === 'c-bicycling') await shot(page, info, '204-en-bici');
    await end(page); await expect(page).toHaveURL(/\/ruta\//); await page.goto('/cardio'); await expect(page.getByRole('region', { name: 'Lo de siempre' })).toContainText(name);
  }
  // Elegir y empezar sin esperar: se graba lo elegido, y el mapa también lo dice.
  await out(page); await page.evaluate(() => { const s = document.querySelector<HTMLSelectElement>('run-panel select')!; s.value = 'c-bicycling'; s.dispatchEvent(new Event('change')); [...document.querySelectorAll('button')].find((b) => b.textContent!.trim() === 'Empezar')!.click(); });
  await expect(button(page, 'Pausar')).toBeVisible(); expect((await phoneState(page)).kind).toBe('cycling'); await expect(map(page).getByRole('region', { name: 'Mapa: Montar en bici' })).toBeVisible();
});

test('T35-C9 · se puede apuntar a mano como antes', async ({ page }) => {
  await maps(page); await phone(page); await out(page); await button(page, 'Apuntarlo a mano').click(); const d = page.getByRole('dialog'); await expect(d).toBeVisible(); await d.getByRole('textbox', { name: 'Distancia' }).fill('5'); await d.getByRole('textbox', { name: 'Distancia' }).press('Enter'); await button(page, 'Marcar como hecho').click(); await button(page, 'Cerrar').click(); await expect(card(page, 'Correr fuera')).toContainText('Hecho');
  // Ya hecho, su pastilla abre la ficha y no el mapa.
  await card(page, 'Correr fuera').locator('.open').click(); await expect(d).toBeVisible(); await expect(map(page)).toHaveCount(0);
});

test('T35-C9 · en la web, que no graba, lo dice y ofrece apuntarlo a mano', async ({ page }, info) => {
  const errors = errorsOf(page); await page.goto('/'); await button(page, 'Salir a correr').click(); await expect(page.getByRole('heading', { name: 'Correr fuera' })).toBeVisible(); await expect(page.getByText('La ruta solo se graba con la app de Android. Aquí puedes apuntar lo que has hecho.')).toBeVisible(); await shot(page, info, '205-correr-en-la-web');
  await page.getByRole('textbox', { name: 'Distancia' }).fill('5'); await page.getByRole('textbox', { name: 'Distancia' }).press('Enter'); await button(page, 'Guardar').click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); expect(errors).toEqual([]);
});

test('T35-C10 · cabe sin desplazar en un móvil pequeño y se lee en los seis temas', async ({ page }, info) => {
  await maps(page); await phone(page, { free: false, brand: 'google' }); await page.setViewportSize({ width: 360, height: 640 }); await out(page); const still = async (name: string) => { await fits(page, name); await uncut(page, name); expect(await panel(page).evaluate((e) => e.scrollHeight - e.clientHeight), `se desplaza ${name}`).toBeLessThanOrEqual(0); expect((await map(page).boundingBox())!.height).toBeGreaterThanOrEqual(189); };
  await still('antes'); await go(page); await walk(page, WALK.slice(0, 1100)); await still('en marcha');
  for (const { id } of THEMES) { await page.evaluate((t) => { localStorage.setItem('gym.tema', t); }, id); await page.reload(); await expect(num(page, 'Distancia')).toContainText('3,'); await a11y(page, id); await page.screenshot({ path: `test-results/shots/206-correr-${id}-${info.project.name}.png` }); }
  await button(page, 'Pausar').click(); await still('en pausa'); await bigText(page); await fits(page, 'con la letra al doble'); await uncut(page, 'con la letra al doble');
});

test('T33-C4 · sin permiso, con el aproximado o negado, lo dice y no graba', async ({ page }, info) => {
  await maps(page); await phone(page, { permission: 'prompt', place: null, answer: 'approx' }); await out(page); await expect(page.getByText('Solo se usa en esta pantalla y mientras grabas')).toBeVisible(); await a11y(page, 'sin permiso');
  await button(page, 'Empezar').click(); await expect(page.getByText('Android solo da tu zona aproximada')).toBeVisible(); expect((await phoneState(page)).open).toBe(false); await shot(page, info, '207-permiso-aproximado');
  await set(page, { permission: 'denied', answer: 'denied' }); await expect(page.getByText('Sin permiso de ubicación no se puede grabar la ruta')).toBeVisible(); await button(page, 'Empezar').click(); expect((await phoneState(page)).open).toBe(false); await expect(button(page, 'Apuntarlo a mano')).toBeVisible();
  await set(page, { answer: 'granted' }); await button(page, 'Empezar').click(); await expect(button(page, 'Pausar')).toBeVisible(); expect((await phoneState(page)).open).toBe(true);
});

test('T33-C5 · con la ubicación apagada o sin señal lo dice, y empieza a sumar cuando llega', async ({ page }) => {
  await maps(page); await phone(page, { on: false, place: null }); await out(page); await expect(page.getByText('La ubicación del móvil está apagada')).toBeVisible(); await button(page, 'Encenderla').click(); await set(page, { on: true }); await expect(page.getByText('Buscando el GPS…')).toBeVisible(); await set(page, { place: { lat: 40.4153, lon: -3.6835, acc: 28 } }); await expect(page.getByText('GPS listo, con poca señal: 28 m de error')).toBeVisible();
  await set(page, { place: null }); await go(page); await expect(page.getByText('Sin señal del GPS')).toBeVisible(); await expect(num(page, 'Distancia')).toHaveText('0,00 km'); await walk(page, WALK.slice(0, 200)); await expect(page.getByText('Sin señal del GPS')).toHaveCount(0); await expect(num(page, 'Distancia')).toContainText('0,5');
});

test('T33-C6 · el GPS se busca solo mientras se mira la pantalla de correr', async ({ page }) => {
  await maps(page); await phone(page); await page.goto('/'); await expect(button(page, 'Salir a correr')).toBeVisible(); const asked = () => page.evaluate(() => (window as any).orders.filter((o: string) => o === 'Route.watch').length); expect(await asked()).toBe(0); await button(page, 'Salir a correr').click(); await expect(map(page)).toBeVisible(); await expect.poll(asked).toBe(1); await button(page, 'Ejercicios').click(); await expect.poll(asked).toBe(2);
});

test('T33-C2 · en un móvil que ahorra batería lo avisa una vez, y se puede quitar', async ({ page }) => {
  await maps(page); await phone(page, { free: false, brand: 'xiaomi' }); await out(page); await expect(page.getByText('Este móvil puede cortar la grabación')).toBeVisible(); await a11y(page, 'batería'); await button(page, 'Ya está').click(); await expect(page.getByText('Este móvil puede cortar la grabación')).toHaveCount(0); await page.reload(); await expect(button(page, 'Empezar')).toBeVisible(); await expect(page.getByText('Este móvil puede cortar la grabación')).toHaveCount(0);
});

test('T35-C12 · una sesión sin salir a correr es la de siempre: ni GPS, ni mapa', async ({ page }) => {
  const errors = errorsOf(page), asked: string[] = []; page.on('request', (r) => asked.push(r.url())); await phone(page); await page.goto('/'); await begin(page, [['c-barbell-squat', '80000:8:;80000:8:'], ['c-running-treadmill', 'd5000t1800'], ['c-plank', '::45']]);
  await expect(card(page, 'Sentadilla')).toBeVisible(); await expect(map(page)).toHaveCount(0); await expect(page.getByRole('button', { name: 'Iniciar', exact: true })).toBeVisible();
  for (const n of [0, 1, 2]) { const c = page.locator('session-card').nth(n); await c.locator('.open').click(); await expect(page.getByRole('dialog')).toBeVisible(); await expect(map(page)).toHaveCount(0); await button(page, 'Cerrar').click(); await expect(page.getByRole('dialog')).toHaveCount(0); }
  await button(page, 'Iniciar').click(); expect((await phoneState(page)).clock.running).toBe(true); expect((await phoneState(page)).id).toBeNull();
  expect((await orders(page)).filter((o) => o.startsWith('Route.') && o !== 'Route.get')).toEqual([]); expect(asked.filter((u) => /openfreemap|ign\.es|elevation|\/mapa\//.test(u))).toEqual([]);
  // Tampoco se descarga el programa que lo dibuja.
  const scripts = asked.filter((u) => /\.js$/.test(u)); expect(scripts.length).toBeGreaterThan(0); for (const u of scripts) expect((await (await page.request.get(u)).text()).includes('maplibre'), u).toBe(false); expect(errors).toEqual([]);
});
