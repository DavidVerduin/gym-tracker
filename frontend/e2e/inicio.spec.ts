import { expect, Page, test } from '@playwright/test';
import { fits } from './helpers';
import { music, native, orders, timer } from './native';
import { begin, card, DAY, dump } from './session';

/** La animación de inicio (`public/inicio.js`). Las demás pruebas piden menos movimiento, y con eso no sale. */
test.use({ contextOptions: { reducedMotion: 'no-preference' } });

const intro = (page: Page) => page.locator('#inicio');
const start = (page: Page) => page.getByRole('button', { name: 'Iniciar', exact: true });
const song = { allowed: true, playing: true, title: 'Canción', artist: 'Grupo', cover: '' };
/** Para las cargas que vengan: apunta si llega a salir y todas sus animaciones de guion. Con `still` nacen todas paradas, y con `hold` además no corren sus topes de tiempo, para medir con calma; con `once` sale una sola vez, como de verdad. */
const watch = (page: Page, o: { still?: boolean; hold?: boolean; once?: boolean } = {}) => page.addInitScript(({ still, hold, once }) => {
  const w = window as any, animate = Element.prototype.animate; w.all = []; w.had = false; if (!once) try { sessionStorage.removeItem('gym.inicio'); } catch { /* página en blanco */ }
  if (hold) { const later = window.setTimeout; window.setTimeout = ((f: any, ...a: any[]) => (['go', 'end'].includes(f?.name) ? 0 : (later as any)(f, ...a))) as typeof later; }
  if (still) { const s = new CSSStyleSheet(); s.replaceSync('#inicio,#inicio *{animation-play-state:paused!important}'); document.adoptedStyleSheets = [s]; }
  Element.prototype.animate = function (...a) { const r = animate.apply(this, a); w.all.push(r); if (still) r.pause(); return r; };
  new MutationObserver((_, m) => { if (document.getElementById('inicio')) { w.had = true; m.disconnect(); } }).observe(document, { childList: true, subtree: true });
}, { still: !!(o.still || o.hold), hold: !!o.hold, once: !!o.once });
/** Deja una sesión guardada. Va antes de `watch`, que es para la carga siguiente. */
async function saved(page: Page, session = true) {
  if (session) await native(page, { Timer: timer, Music: music(song) });
  await page.goto('/'); if (session) await begin(page, DAY); else await expect(page.getByRole('heading', { name: '¿Qué toca hoy?' })).toBeAttached();
}
/** Primera parte: para la animación en un instante, en milisegundos. */
const freeze = (page: Page, ms: number) => page.evaluate((t) => { for (const a of document.getAnimations()) if (a instanceof CSSAnimation && a.animationName.startsWith('inicio')) { a.pause(); a.currentTime = t; } }, ms);
/** Segunda parte, el giro y el reparto. */
const opened = async (page: Page) => { await page.evaluate(() => { for (const a of document.getAnimations()) if (a instanceof CSSAnimation && a.animationName !== 'inicio-fin' && a.animationName.startsWith('inicio')) a.finish(); }); await shared(page); };
const shared = (page: Page) => page.waitForFunction(() => (window as any).all.length > 5);
const seek = (page: Page, ms: number) => page.evaluate((t) => { for (const a of (window as any).all) { a.pause(); a.currentTime = t; } }, ms);
type Box = { x: number; y: number; w: number; h: number; l: number; r: number };
const parts = (page: Page) => page.evaluate(() => {
  const of = (e: Element) => { const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, l: b.left, r: b.right }; }, one = (s: string) => of(document.querySelector(`#inicio ${s}`)!);
  return { left: ['small', 'big', 'new'].map((k) => one(`.left.${k}`)), right: ['new', 'big', 'small'].map((k) => one(`.right.${k}`)), letters: [...document.querySelectorAll('#inicio .word path')].map(of), W: innerWidth, H: innerHeight };
}) as Promise<{ left: Box[]; right: Box[]; letters: Box[]; W: number; H: number }>;

for (const session of [true, false]) test(`T23-C1 · cerrada, abierta con OGAGYM de barra, giro horario y un lado a cada extremo de la lista, ${session ? 'con' : 'sin'} sesión`, async ({ page }, info) => {
  test.slow(); await saved(page, session); await watch(page, { hold: true }); await page.reload(); await freeze(page, 0);
  // Cerrada: cuatro discos a la vista (pequeño, grande, grande, pequeño), y los otros dos justo detrás de los grandes.
  let p = await parts(page); const mid = p.W / 2, row = [p.left[0], p.left[1], p.right[1], p.right[2]]; expect(row.map((d) => Math.round(d.x - mid))).toEqual([-42, -14, 14, 42]); expect(row.map((d) => Math.round(d.h))).toEqual([88, 150, 150, 88]);
  for (const [hid, big] of [[p.left[2], p.left[1]], [p.right[0], p.right[1]]]) { expect(hid.x).toBeCloseTo(big.x, 0); expect(hid.h).toBeLessThan(big.h); } expect(Math.abs(p.left[1].y - p.H / 2)).toBeLessThan(1); await page.screenshot({ path: `test-results/shots/170-inicio-cerrada-${info.project.name}.png` });
  // Mientras se abre, la palabra nunca pisa los discos.
  for (let t = 160; t <= 940; t += 60) { await freeze(page, t); p = await parts(page); expect(p.letters[0].l, `a los ${t} ms`).toBeGreaterThan(p.left[2].r - 5); expect(p.letters[5].r, `a los ${t} ms`).toBeLessThan(p.right[0].l + 5); }
  // Abierta: tres y tres, sin tocarse, y el nombre llena el hueco.
  const all = [...p.left, ...p.letters, ...p.right]; expect(p.letters).toHaveLength(6); all.slice(1).forEach((d, i) => expect(d.l, `pieza ${i + 1}`).toBeGreaterThan(all[i].r - 0.5)); expect(p.letters[0].l - p.left[2].r).toBeLessThan(12); expect(p.right[0].l - p.letters[5].r).toBeLessThan(12); await fits(page);
  await page.screenshot({ path: `test-results/shots/171-inicio-abierta-${info.project.name}.png` }); await opened(page);
  // Gira en sentido horario: lo de la izquierda sube por la izquierda y lo de la derecha baja por la derecha. Nada se sale de la pantalla.
  for (let t = 0; t <= 700; t += 50) { await seek(page, t); p = await parts(page); for (const d of [...p.left, ...p.right]) { expect(d.l, `se sale a los ${t} ms`).toBeGreaterThan(-6); expect(d.r, `se sale a los ${t} ms`).toBeLessThan(p.W + 6); } if (t === 250) { expect(p.left[0].x).toBeLessThan(mid - 20); expect(p.left[0].y).toBeLessThan(p.H / 2 - 20); expect(p.right[2].x).toBeGreaterThan(mid + 20); expect(p.right[2].y).toBeGreaterThan(p.H / 2 + 20); await page.screenshot({ path: `test-results/shots/172-inicio-gira-${info.project.name}.png` }); } }
  // Cada disco acaba siendo una pieza de la aplicación: tumbado, en su sitio y de su tamaño. Un lado queda por encima de la lista y el otro por debajo.
  const real = await page.evaluate(() => [...document.querySelectorAll('ui-clock .ctl, .bar, ui-music section, ui-nav:not(.inline), session-card, main .panel, main .btn')].map((e) => { const b = e.getBoundingClientRect(); return { is: e.localName === 'session-card' ? 'pastilla' : e.matches('.ctl, .bar') ? 'arriba' : e.closest('ui-music, ui-nav') ? 'abajo' : 'otra', l: b.left, r: b.right, y: b.top + Math.min(b.height, innerHeight - b.top) / 2, top: b.top }; }));
  const on = (d: Box) => real.findIndex((e) => Math.abs(e.l - d.l) < 3 && Math.abs(e.r - d.r) < 3 && (Math.abs(e.y - d.y) < 3 || Math.abs(e.top - (d.y - d.h / 2)) < 3)), up = p.left.map(on), down = [...p.right].reverse().map(on); expect([...up, ...down], 'todos sobre una pieza').not.toContain(-1);
  expect(real[up[0]].is).toBe('arriba'); expect(real[down[0]].is).toBe('abajo'); if (session) { expect([...up.slice(1), ...down.slice(1)].map((i) => real[i].is)).toEqual(Array(4).fill('pastilla')); expect(new Set([...up, ...down]).size).toBeGreaterThan(4); } expect(Math.max(...up.map((i) => real[i].top))).toBeLessThanOrEqual(Math.min(...down.map((i) => real[i].top)));
  await page.evaluate(() => { for (const a of (window as any).all) a.play(); }); await expect(intro(page)).toHaveCount(0); await expect(start(page)).toBeVisible();
});

for (const [part, moments] of [['mientras se abre', [0, 300, 600, 900]], ['mientras se reparte', [60, 280, 450, 600, 760]]] as const) test(`T23-C2 · el primer toque ya hace lo suyo, ${part}`, async ({ page }) => {
  test.slow(); await saved(page); await watch(page, { hold: true });
  for (const t of moments) {
    await page.reload(); await start(page).waitFor(); await freeze(page, t); if (part === 'mientras se reparte') { await opened(page); await seek(page, t); }
    await expect(intro(page)).toBeAttached(); const b = (await start(page).boundingBox())!; if (test.info().project.use.hasTouch) await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await expect.poll(() => orders(page), `a los ${t} ms`).toContain('Timer.toggle'); await expect(intro(page), `quitada a los ${t} ms`).toHaveCount(0, { timeout: 1000 }); expect((await orders(page)).filter((o) => o === 'Timer.toggle')).toHaveLength(1);
  }
});

test('T23-C2 · sin parar nada, se empieza una serie en cuanto se ve la lista', async ({ page }) => {
  await saved(page); await watch(page); await page.reload(); await page.getByRole('button', { name: '+1 serie de Press de banca con barra' }).click(); await expect(card(page, 'Press de banca con barra')).toContainText('3 de 4'); await expect(intro(page)).toHaveCount(0, { timeout: 1000 });
});

test('T23-C3 · con la animación congelada y encima para siempre, la aplicación carga y se usa entera', async ({ page }) => {
  test.slow(); await saved(page); await watch(page);
  await page.addInitScript(() => {
    // Sus animaciones, paradas desde el primer instante, y sin nada que la quite: ni un toque, ni sus topes de tiempo, ni el aviso de que ya hay pantalla.
    const s = new CSSStyleSheet(); s.replaceSync('#inicio,#inicio *,#inicio *::before,#inicio *::after{animation-play-state:paused!important}'); document.adoptedStyleSheets = [s]; const add = window.addEventListener, later = window.setTimeout;
    window.addEventListener = function (this: Window, k: string, f: any, o?: any) { if (!['leave', 'step'].includes(f?.name)) add.call(this, k, f, o); } as typeof add; window.setTimeout = ((f: any, ...a: any[]) => (f?.name === 'go' ? 0 : (later as any)(f, ...a))) as typeof later;
  });
  await page.reload(); await expect(intro(page)).toBeVisible(); await start(page).click(); expect(await orders(page)).toContain('Timer.toggle');
  await page.getByRole('button', { name: '+1 serie de Press de banca con barra' }).click(); await expect(card(page, 'Press de banca con barra')).toContainText('3 de 4'); await card(page, 'Jalón al pecho').getByRole('button').first().click(); const sheet = page.getByRole('dialog'); await sheet.getByRole('button', { name: 'Marcar todas hechas' }).click(); await sheet.getByRole('button', { name: 'Cerrar' }).click(); await expect(card(page, 'Jalón al pecho')).toContainText('4 de 4');
  await page.getByRole('button', { name: 'Terminar sesión' }).click(); await expect(page).toHaveURL(/hecha/); const [sets, sessions] = await dump(page, 'set', 'session'); expect(sets).toHaveLength(4 + 3 + 4); expect(sessions[0]['end']).toBeTruthy();
  await page.goBack(); await page.getByRole('link', { name: 'Ajustes' }).click(); await page.getByRole('radio', { name: 'Coral' }).check({ force: true }); await expect(page.locator('html')).toHaveAttribute('data-theme', 'coral'); await expect(intro(page), 'seguía encima').toBeVisible();
});

const FAILS: [string, (page: Page) => Promise<unknown>, boolean][] = [
  ['no llega su fichero', (page) => page.route('**/inicio.js', (r) => r.abort()), true],
  ['el navegador no sabe animar desde el guion', (page) => page.addInitScript(() => { delete (Element.prototype as any).animate; }), true],
  ['falla a mitad', (page) => page.addInitScript(() => { let n = 0; const f = Element.prototype.animate; Element.prototype.animate = function (...a) { if (++n > 3) throw new Error('de prueba'); return f.apply(this, a); }; }), true],
  ['las animaciones se quedan paradas', (page) => watch(page, { still: true }), true],
  ['los datos no terminan de abrirse', (page) => page.addInitScript(() => { indexedDB.open = () => ({}) as IDBOpenDBRequest; }), false],
  ['la aplicación no arranca', (page) => page.route('**/main-*.js', (r) => r.abort()), false],
  ['la aplicación no arranca y tampoco van los temporizadores', async (page) => { await page.route('**/main-*.js', (r) => r.abort()); await page.addInitScript(() => { window.setTimeout = (() => 0) as unknown as typeof setTimeout; }); }, false],
];
for (const [what, spoil, usable] of FAILS) test(`T23-C4 · se quita sola en menos de cinco segundos si ${what}`, async ({ page }) => {
  await spoil(page); await page.goto('/', { waitUntil: 'commit' }); await page.waitForFunction(() => document.body?.childElementCount); await expect(intro(page)).toBeHidden({ timeout: 5000 });
  if (usable) { await page.getByRole('button', { name: 'Empezar una sesión vacía' }).click(); await expect(page.getByRole('button', { name: 'Terminar sesión' })).toBeVisible(); expect(await page.locator('main').evaluate((e) => getComputedStyle(e).opacity)).toBe('1'); }
});

test('T23-C5 · sale al abrir de cero, no al recargar, al moverse por la aplicación ni al volver a ella', async ({ page, context }) => {
  const had = (p: Page) => p.evaluate(() => (window as any).had); await watch(page, { once: true }); await page.goto('/'); expect(await had(page)).toBe(true); await expect(intro(page)).toHaveCount(0); await page.getByRole('link', { name: 'Progreso' }).click(); await page.getByRole('link', { name: 'Sesión' }).click(); await expect(intro(page)).toHaveCount(0);
  await page.reload(); await expect(start(page)).toBeVisible(); expect(await had(page)).toBe(false);
  const other = await context.newPage(); await watch(other, { once: true }); await other.goto('/'); expect(await had(other), 'en otra pestaña, otra vez').toBe(true);
  // En la APK, Android la había cerrado por su cuenta y se vuelve a ella; y a la inversa.
  for (const fresh of [false, true]) { const app = await context.newPage(); await watch(app, { once: true }); await app.addInitScript((f) => { (window as any).OgagymStart = { fresh: () => f }; }, fresh); await app.goto('/'); await expect(start(app)).toBeVisible(); expect(await had(app)).toBe(fresh); }
  // Si se cambia de aplicación a mitad, a la vuelta ya no está.
  const away = await context.newPage(); await watch(away, { still: true, once: true }); await away.goto('/'); await expect(intro(away)).toBeAttached(); await away.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true }); document.dispatchEvent(new Event('visibilitychange')); }); expect(await intro(away).count()).toBe(0);
});

test('T23-C6 · con menos movimiento no sale', async ({ page }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await watch(page); await page.goto('/'); await expect(start(page)).toBeVisible(); expect(await page.evaluate(() => (window as any).had)).toBe(false); });

test('T23-C6 · el lector de pantalla no la lee, no mueve el foco y cualquier tecla la quita', async ({ page, browserName }) => {
  await watch(page, { hold: true }); await page.goto('/'); await freeze(page, 500); await start(page).waitFor(); await expect(intro(page)).toHaveAttribute('aria-hidden', 'true'); expect(await intro(page).locator('a,button,input,[tabindex]').count()).toBe(0);
  const read = await page.locator('body').ariaSnapshot(); expect(read).not.toMatch(/OGAGYM/i); expect(read).toContain('Iniciar'); expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY');
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab'); expect(await page.evaluate(() => !!document.activeElement?.closest('app-root')), 'la primera tecla ya mueve el foco por la aplicación').toBe(true); await expect(intro(page)).toHaveCount(0, { timeout: 1000 });
});

test('T23-C7 · solo mueve lo que se anima sin pasar por el hilo de la aplicación, y al acabar no deja nada', async ({ page }) => {
  await page.addInitScript(() => { const w = window as any; w.ears = []; for (const t of [window, document]) { const add = t.addEventListener; t.addEventListener = function (this: any, k: string, f: any, o?: any) { if (o?.signal) w.ears.push(o.signal); add.call(this, k, f, o); } as any; } });
  await saved(page); await watch(page); const before = await page.locator('app-root').evaluate((e) => e.querySelectorAll('[style*=opacity],[style*=translate]').length); await page.reload(); const seen = new Set<string>();
  const look = () => page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest('#inicio') || !(a instanceof CSSAnimation)).filter((a) => (a as CSSAnimation).animationName !== 'inicio-fin' /* el tope: un solo cambio, sin movimiento */).flatMap((a) => (a.effect as KeyframeEffect).getKeyframes().flatMap((k) => Object.keys(k)))).then((l) => l.forEach((k) => seen.add(k)));
  await look(); await shared(page); await look(); const moved = [...seen].filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)); expect(moved.sort()).toEqual(['opacity', 'rotate', 'scale', 'translate']);
  await expect(intro(page)).toHaveCount(0); expect(await page.evaluate(() => ({ moving: document.getAnimations().length, ears: (window as any).ears.length > 3 && (window as any).ears.every((s: AbortSignal) => s.aborted), how: sessionStorage.getItem('gym.inicio') }))).toEqual({ moving: 0, ears: true, how: 'entera' });
  expect(await page.locator('app-root').evaluate((e) => e.querySelectorAll('[style*=opacity],[style*=translate]').length)).toBe(before);
});
