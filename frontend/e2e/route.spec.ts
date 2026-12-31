import { expect, test, type Page } from '@playwright/test';
import { clock, flip } from '@shared/src/cardio.js';
import { toneColor } from '@shared/src/map.js';
import { splits, summary } from '@shared/src/route.js';
import { THEMES } from '@shared/src/themes.js';
import { serveShared } from './account';
import { fixes, phone, walk } from './carrera';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { count, drawn, HEIGHTS, keepRoute, looking, map, maps, rgb, trip } from './mapa';
import { dump } from './session';

const ID = 'ruta-de-prueba', button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' }), nf = (n: number, d: number) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
/** Los seis datos, tal como se leen. */
const facts = (p: Page) => p.getByRole('region', { name: 'La ruta', exact: true }).locator('dl div').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.querySelector('dt')!.textContent!, e.querySelector('dd')!.textContent!])));
const kms = (p: Page) => p.getByRole('region', { name: 'Cada kilómetro' }).getByRole('listitem').getByRole('button'), slider = (p: Page) => p.getByRole('slider', { name: 'Recorrer la ruta' });
type Kept = Parameters<typeof keepRoute>[3];
/** Una ruta guardada, abierta en su pantalla. */
async function open(page: Page, r = trip(), o: Kept = {}) { await page.goto('/ajustes'); await keepRoute(page, ID, r, o); await page.goto(`/ruta/${ID}`); await expect(map(page)).toBeVisible(); }
const HILLY = trip({ pace: [300, 330, 240, 300, 360], metres: 4500, alt: (d) => 650 + 20 * Math.sin((d / 4500) * Math.PI * 2) });
const read = (r: ReturnType<typeof trip>) => { const s = summary(r); return { km: nf(Math.floor(s.dist / 10) / 100, 2), tiempo: clock(s.secs), 'min/km de media': clock(flip(s.speed, 'km')), 'km/h de media': nf(s.speed / 1000, 1), 'de subida': `${s.up} m`, 'de bajada': `${s.down} m` }; };

test('T36-C1 · los datos salen de las mismas cuentas que en marcha y coinciden con lo apuntado', async ({ page }, info) => {
  const errors = errorsOf(page); await maps(page); await open(page, HILLY); expect(await facts(page)).toEqual(read(HILLY)); expect(await facts(page)).toEqual({ km: '4,50', tiempo: '22:30', 'min/km de media': '5:00', 'km/h de media': '12,0', 'de subida': '39 m', 'de bajada': '40 m' }); await expect(page.getByText('se corrigió a mano')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Correr fuera'); await drawn(page); const [key, credit] = await Promise.all([page.locator('.key').boundingBox(), page.locator('.credit').boundingBox()]); expect(key!.y + key!.height, 'la leyenda no tapa de quién es el mapa').toBeLessThanOrEqual(credit!.y); expect((await count(page, rgb(toneColor(1)))).n, 'lo rápido').toBeGreaterThan(150); expect((await count(page, rgb(toneColor(0)))).n, 'lo lento').toBeGreaterThan(150); await shot(page, info, '210-ruta'); expect(errors).toEqual([]);
  // Si se corrige en la sesión, se dice: aquí sigue lo que se grabó.
  await open(page, HILLY, { legs: 'd4800t1350c40' }); await expect(page.getByText('En la sesión se corrigió a mano: 4,80 km en 22:30. Aquí se ve lo que grabó el GPS.')).toBeVisible(); expect((await facts(page))['km']).toBe('4,50');
});

test('T36-C1 · al terminar de correr se ve lo que se ha apuntado', async ({ page }) => {
  await maps(page); await phone(page); await page.goto('/'); await button(page, 'Salir a correr').click(); await button(page, 'Empezar').click(); await expect(button(page, 'Pausar')).toBeVisible(); await walk(page, fixes({ metres: 2300 })); await button(page, 'Pausar').click(); await page.waitForTimeout(700); await button(page, 'Terminar').click(); await expect(page).toHaveURL(/\/ruta\//); await expect(kms(page)).toHaveCount(3); await serveShared(page);
  const [[set]] = await dump(page, 'set'), [, dist, secs, up] = /^d(\d+)t(\d+)c(\d+)$/.exec(set['legs'])!.map(Number), f = await facts(page); expect(f['km']).toBe(nf(Math.floor(dist / 10) / 100, 2)); expect(f['tiempo']).toBe(clock(secs)); expect(f['de subida']).toBe(`${up} m`); await expect(page.getByText('se corrigió a mano')).toHaveCount(0);
  await page.getByRole('link', { name: 'Ver la sesión' }).click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible();
});

test('T36-C2 · cada kilómetro dice su ritmo, cuánto se separa de la media y su desnivel', async ({ page }) => {
  await maps(page); await open(page, HILLY); const l = splits(HILLY); await expect(kms(page)).toHaveCount(5); await expect(page.getByText('El más rápido fue el 3, en 4:00.')).toBeVisible();
  const text = await kms(page).evaluateAll((l) => l.map((e) => [...e.children].slice(1).map((x) => x.textContent!.trim()))); expect(text.map((x) => [x[0], x[1]])).toEqual([['1', '5:00'], ['2', '5:30'], ['3', '4:00'], ['4', '5:00'], ['0,50', '6:00']]); expect(text.map((x) => x[3])).toEqual(l.map((k) => `↑${k.up} ↓${k.down} m`));
  await expect(kms(page).nth(1)).toHaveAccessibleName(/^Kilómetro 2, a 5:30 por kilómetro\. 30 segundos más lento que la media\. Sube \d+ metros y baja \d+$/); await expect(kms(page).nth(0)).toHaveAccessibleName(/Como la media/); await expect(kms(page).nth(4)).toHaveAccessibleName(/^Últimos 500 metros, a 6:00/);
  // Las barras: a cada lado de la media, y la más larga la que más se separa.
  const bars = await kms(page).locator('.gauge').evaluateAll((l) => l.map((b) => { const o = b.getBoundingClientRect(), i = b.firstElementChild!.getBoundingClientRect(); return { side: Math.sign(Math.round((i.left + i.right - o.left - o.right) / 2)), wide: i.width / o.width }; }));
  expect(bars[0].wide).toBeLessThan(0.01); expect([bars[1].side, bars[2].side, bars[4].side]).toEqual([-1, 1, -1]); expect(bars[2].wide).toBeGreaterThan(bars[1].wide); expect(Math.max(...bars.map((b) => b.wide))).toBeLessThan(0.5);
  expect(bars[2].wide, 'la más larga casi llena su lado').toBeGreaterThan(0.45); expect(await kms(page).nth(2).locator('.gauge').evaluate((e) => e.getBoundingClientRect().width)).toBeGreaterThan(80);
  // Kilómetros iguales: ninguno es el mejor, y las barras no exageran.
  await open(page, trip({ pace: [300, 301, 300, 299] })); expect((await kms(page).evaluateAll((l) => l.map((e) => e.children[2].textContent)))).toEqual(['5:00', '5:01', '5:00', '4:59']); expect(Math.max(...await kms(page).locator('.gauge').evaluateAll((l) => l.map((b) => b.firstElementChild!.getBoundingClientRect().width / b.getBoundingClientRect().width)))).toBeLessThan(0.05);
  // En bici se mira la velocidad.
  await open(page, trip({ pace: [150, 120, 180] }), { exercise: 'c-bicycling' }); expect((await kms(page).evaluateAll((l) => l.map((e) => e.children[2].textContent)))).toEqual(['24,0', '30,0', '20,0']); await expect(page.getByText('El más rápido fue el 2, a 30,0.')).toBeVisible(); await expect(kms(page).nth(1)).toHaveAccessibleName(/a 30,0 km\/h\. 6,0 km\/h más rápido que la media/); expect(Object.keys(await facts(page))).toEqual(['km', 'tiempo', 'km/h de media', 'de subida', 'de bajada']);
});

test('T36-C3 · al tocar un kilómetro se ve en el mapa, y el perfil dice dónde, a qué ritmo y a qué altura', async ({ page }, info) => {
  const errors = errorsOf(page); await maps(page); await open(page, HILLY); await drawn(page); const all = await looking(page);
  await kms(page).nth(2).click(); await expect(kms(page).nth(2)).toHaveAttribute('aria-pressed', 'true'); await expect.poll(async () => (await looking(page)).zoom).toBeGreaterThan(all.zoom + 0.5); await drawn(page); await page.evaluate(() => scrollTo(0, 0)); await shot(page, info, '211-un-kilometro');
  await kms(page).nth(0).click(); await expect(kms(page).nth(2)).toHaveAttribute('aria-pressed', 'false'); await kms(page).nth(0).click(); await expect.poll(async () => (await looking(page)).zoom).toBeCloseTo(all.zoom, 1);
  // El perfil, con el teclado y con el dedo o el ratón.
  const s = slider(page), tip = page.getByRole('region', { name: 'Perfil' }).getByRole('status'); await expect(tip).toHaveText('Desliza el dedo para ver cada punto'); await s.focus(); await page.keyboard.press('PageUp'); await expect(tip).toHaveText(/^Km 1,0 a 5:1\d min\/km, 670 m de altura\s*$/); await page.keyboard.press('ArrowRight'); await expect(s).toHaveAttribute('aria-valuenow', '1100'); await expect(s).toHaveAttribute('aria-valuetext', /^Kilómetro 1,1, a 5:30 min\/km, 670 m de altura$/);
  await page.keyboard.press('End'); await expect(tip).toHaveText(/^Km 4,5 a 6:00 min\/km, 650 m/); await page.keyboard.press('Home'); await expect(tip).toHaveText(/^Km 0,0 a 5:00 min\/km, 650 m/);
  const b = (await s.boundingBox())!, before = await s.getAttribute('aria-valuenow'); await s.scrollIntoViewIfNeeded(); await s.click({ position: { x: b.width * 0.6, y: 60 } }); await expect(s).not.toHaveAttribute('aria-valuenow', before!); const at = +(await s.getAttribute('aria-valuenow'))!; expect(at).toBeGreaterThan(2000); expect(at).toBeLessThan(3000);
  // Y se señala en el mapa: el punto está donde se iba a esos metros.
  await drawn(page); const spot = HILLY.spots[Math.round(at / 10)], w = await looking(page), box = (await map(page).boundingBox())!, scale = 512 * 2 ** w.zoom, y = (lat: number) => 0.5 - Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI), x = ((spot.lon - w.lon) / 360) * scale + box.width / 2, top = (y(spot.lat) - y(w.lat)) * scale + box.height / 2;
  await page.evaluate(() => scrollTo(0, 0)); const png = (await page.screenshot()).toString('base64'), here = (await map(page).boundingBox())!, dot = await page.evaluate(async ([png, x, y]) => { const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); return [...g.getImageData(Math.round(+x), Math.round(+y), 1, 1).data].slice(0, 3); }, [png, here.x + x, here.y + top] as const);
  expect(Math.max(...dot.map((v, i) => Math.abs(v - rgb('#d1370f')[i]))), `${dot}`).toBeLessThan(30); expect(errors).toEqual([]);
});

test('T36-C4 · sin barómetro el desnivel se corrige con el mapa de alturas, y sin red se queda el del GPS hasta que vuelve', async ({ page }) => {
  const errors = errorsOf(page), wild = trip({ pace: [300, 300, 300], source: 'gps', alt: (d) => 660 + 25 * Math.sin(d / 40) }), bad = summary(wild), net = await maps(page, () => 672); expect(bad.up).toBeGreaterThan(200); net.on = false;
  await open(page, wild); await expect(page.getByText('El desnivel es aproximado, porque sale del GPS.')).toBeVisible(); expect((await facts(page))['de subida']).toBe(`${bad.up} m`); expect((await dump(page, 'set'))[0][0]['legs']).toBe(`d3000t900c${bad.up}`);
  net.on = true; net.asked.length = 0; await page.evaluate(() => dispatchEvent(new Event('online'))); await expect(page.getByText('El desnivel es aproximado')).toHaveCount(0); expect((await facts(page))['de subida']).toBe('0 m'); expect((await dump(page, 'set'))[0][0]['legs']).toBe('d3000t900'); await slider(page).focus(); await page.keyboard.press('PageUp'); await expect(slider(page)).toHaveAttribute('aria-valuetext', /672 m de altura/);
  // Solo se piden las piezas de esa zona, y al volver a abrirla ya no hace falta.
  const asked = net.asked.filter((r) => r.url().startsWith(HEIGHTS)); expect(asked.length).toBeGreaterThan(0); expect(asked.length).toBeLessThanOrEqual(4); for (const r of asked) expect(new URL(r.url()).search).toBe('');
  net.asked.length = 0; await page.reload(); await expect(kms(page)).toHaveCount(3); await page.waitForTimeout(500); expect(net.asked.filter((r) => r.url().startsWith(HEIGHTS))).toEqual([]); expect((await facts(page))['de subida']).toBe('0 m'); expect(errors).toEqual([]);
});

test('T36-C4 · la subida cambiada a mano se respeta, y también se corrige sin entrar en la ruta', async ({ page }) => {
  const net = await maps(page, (_, x) => 640 + 30 * (x % 2)), wild = trip({ pace: [300, 300, 300], source: 'gps', alt: (d) => 660 + 25 * Math.sin(d / 40) }); await page.goto('/ajustes'); await keepRoute(page, ID, wild, { legs: 'd3000t900c15' }); await keepRoute(page, 'otra', wild);
  await page.goto('/ajustes'); await expect.poll(async () => (await dump(page, 'set'))[0].find((s) => s['id'] === 'otra')!['legs'], { timeout: 20_000 }).not.toBe(`d3000t900c${summary(wild).up}`); await expect.poll(async () => net.asked.length).toBeGreaterThan(0); expect((await dump(page, 'set'))[0].find((s) => s['id'] === ID)!['legs']).toBe('d3000t900c15');
  await page.goto('/ruta/otra'); await expect(kms(page)).toHaveCount(3); await expect(page.getByText('El desnivel es aproximado')).toHaveCount(0); const up = parseInt((await facts(page))['de subida']); expect(up).toBeLessThan(120); expect((await dump(page, 'set'))[0].find((s) => s['id'] === 'otra')!['legs']).toBe(`d3000t900${up ? `c${up}` : ''}`);
});

test('T36-C5 · se abre desde la sesión y desde el progreso, también meses después', async ({ page }) => {
  await maps(page); await page.goto('/ajustes'); await keepRoute(page, ID, HILLY, { start: Date.now() - 200 * 86_400_000 }); await keepRoute(page, 'reciente', trip(), { start: Date.now() - 2 * 86_400_000 }); const seen = () => expect(page).toHaveURL(new RegExp(`/ruta/${ID}$`));
  await page.goto('/sesiones'); await page.getByRole('link', { name: /Correr fuera/ }).last().click(); await page.getByRole('link', { name: 'Ver la ruta' }).click(); await seen(); await expect(kms(page)).toHaveCount(5); await page.getByRole('link', { name: 'Volver' }).click(); await expect(page).toHaveURL(`/hecha/${ID}-s`);
  await page.goto('/progreso/c-running-outdoor'); await button(page, 'Todo').click(); await page.getByText('Ver como tabla').click(); await expect(page.getByRole('link', { name: 'Ver la ruta' })).toHaveCount(2); await page.getByRole('link', { name: 'Ver la ruta' }).last().click(); await seen(); await page.goBack();
  // Y desde la ficha del ejercicio, en la propia sesión y en su histórico.
  await page.goto(`/sesion/${ID}-s`); await page.locator('session-card .open').click(); await page.getByRole('dialog').getByRole('link', { name: 'Ver la ruta' }).click(); await seen();
  await page.goto('/sesion/reciente-s'); await page.locator('session-card .open').click(); await button(page, 'Histórico').click(); await page.getByRole('dialog').getByRole('listitem').getByRole('link', { name: 'Ver la ruta' }).click(); await seen();
  // Lo que no se grabó no ofrece ninguna.
  await page.goto('/ruta/no-existe'); await expect(page.getByText('Esta ruta no está en este dispositivo.')).toBeVisible(); await a11y(page, 'sin ruta');
});

test('T36-C6 · borrar la ruta conserva lo apuntado, borrar la sesión borra su ruta, y las dos cosas se deshacen', async ({ page }) => {
  const row = () => page.evaluate(async (id) => { const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok) => { r.onsuccess = () => ok(r.result); }), db = await req(indexedDB.open('gym-rutas')), r = await req<any>(db.transaction('routes').objectStore('routes').get(id)); db.close(); return r && { text: !!r.text, sent: r.sent }; }, ID), link = page.getByRole('link', { name: 'Ver la ruta' });
  await page.clock.install(); await maps(page); await page.goto('/ajustes'); await keepRoute(page, ID, HILLY, { sent: true }); await page.goto(`/hecha/${ID}-s`); await link.click(); await button(page, 'Borrar la ruta').click(); await expect(page.getByText('Ruta borrada. Lo apuntado sigue en la sesión')).toBeVisible(); await expect(page).toHaveURL(`/hecha/${ID}-s`); await expect(link).toHaveCount(0); await expect(page.getByText(/4,5 km · 22:30/)).toBeVisible(); expect(await row()).toEqual({ text: false, sent: false });
  await button(page, 'Deshacer').click(); await expect(link).toBeVisible(); expect(await row()).toEqual({ text: true, sent: false }); await link.click(); await expect(kms(page)).toHaveCount(5); await page.goto(`/hecha/${ID}-s`);
  // Con la sesión se va su ruta. Mientras se pueda deshacer, sigue guardada.
  await button(page, 'Borrar sesión').click(); await expect(button(page, 'Deshacer')).toBeVisible(); expect(await row()).toEqual({ text: true, sent: false }); await button(page, 'Deshacer').click(); await expect(page.getByRole('link', { name: /Correr fuera/ })).toBeVisible(); await page.clock.runFor(70_000); await page.goto(`/ruta/${ID}`); await expect(kms(page)).toHaveCount(5); expect(await row()).toEqual({ text: true, sent: false });
  await page.goto(`/hecha/${ID}-s`); await button(page, 'Borrar sesión').click(); await expect(button(page, 'Deshacer')).toBeVisible(); await page.goto(`/ruta/${ID}`); await expect(page.getByText('Esta ruta no está en este dispositivo.')).toBeVisible(); await page.clock.runFor(70_000); await expect.poll(row).toEqual({ text: false, sent: false });
});

test('T36-C7 · una ruta de cuatro horas abre en menos de un segundo', async ({ page }) => {
  await maps(page); const long = trip({ pace: Array.from({ length: 43 }, (_, i) => 320 + 30 * Math.sin(i)), alt: (d) => 700 + 80 * Math.sin(d / 3000) }); expect(long.secs / 3600).toBeGreaterThan(3.7); expect(long.spots.length).toBeGreaterThan(4000);
  // La pantalla ya se ha abierto antes con otra: aquí se mide la ruta y no la primera descarga.
  await page.goto('/ajustes'); await keepRoute(page, 'corta', trip()); await keepRoute(page, ID, long); await page.goto('/ruta/corta'); await drawn(page); await page.goto(`/hecha/${ID}-s`); const link = page.getByRole('link', { name: 'Ver la ruta' }); await expect(link).toBeVisible();
  const took = await link.evaluate((a) => new Promise<number>((ok) => { const from = performance.now(), look = () => (document.querySelectorAll('km-list li').length === 43 && document.querySelector('alt-profile path') ? requestAnimationFrame(() => ok(performance.now() - from)) : requestAnimationFrame(look)); (a as HTMLElement).click(); look(); })); expect(took).toBeLessThan(1000);
  await drawn(page); await expect(kms(page).last()).toHaveAccessibleName(/^Kilómetro 43/);
});

test('T36-C7 · se lee en un móvil pequeño, con el texto al doble, en los seis temas y sin ver el mapa ni las gráficas', async ({ page }, info) => {
  await maps(page); await page.setViewportSize({ width: 360, height: 640 }); await open(page, HILLY); await fits(page, 'la ruta'); await uncut(page, 'la ruta');
  for (const { id } of THEMES) { await page.evaluate((t) => { localStorage.setItem('gym.tema', t); }, id); await page.reload(); await expect(kms(page)).toHaveCount(5); await kms(page).nth(1).click(); await slider(page).focus(); await page.keyboard.press('PageUp'); await a11y(page, id); await page.screenshot({ path: `test-results/shots/212-ruta-${id}-${info.project.name}.png`, fullPage: true }); }
  // Todo está también en palabras: el mapa y el dibujo del perfil no dicen nada que no se pueda leer.
  await expect(map(page).getByRole('region', { name: 'Mapa de la ruta: Correr fuera' }).or(map(page).getByRole('img', { name: 'Mapa de la ruta: Correr fuera' }))).toHaveCount(1); await expect(slider(page)).toHaveAttribute('aria-valuetext', /Kilómetro 1,0, a .* min\/km, \d+ m de altura/);
  await bigText(page); await fits(page, 'texto al doble'); await uncut(page, 'texto al doble');
});

test('T36-C1 · sin altura no se inventa el desnivel', async ({ page }) => {
  await maps(page); await open(page, trip({ source: 'none', alt: () => 0 })); expect(await facts(page)).toMatchObject({ 'de subida': '–', 'de bajada': '–' }); await expect(page.getByText('El GPS no dio la altura, así que no hay desnivel.')).toBeVisible(); await expect(page.getByRole('region', { name: 'Perfil' })).toHaveCount(0); await expect(kms(page).first()).toHaveAccessibleName(/^Kilómetro 1, a 5:00 por kilómetro\. [^.]*\.$/);
});
