import { expect, Page, test } from '@playwright/test';
import { THEMES } from '@shared/src/themes.js';
import { bigText, errorsOf, fits, shot, worst } from './helpers';
import { music, native, orders, tell, timer } from './native';
import { begin, DAY } from './session';

test('la música enseña lo que suena y manda las órdenes', async ({ page }, info) => {
  const errors = errorsOf(page), song = { allowed: true, playing: true, title: 'Una canción con un título larguísimo que no cabe', artist: 'Un grupo' };
  await native(page, { Timer: timer, Music: music(song) }); await page.goto('/'); await begin(page, DAY);
  const bar = page.getByRole('region', { name: 'Música' }); await expect(bar).toContainText('Una canción'); await shot(page, info, '10-musica');
  await bar.getByRole('button', { name: 'Pausar música' }).click(); await tell(page, 'Music', { ...song, playing: false }); await bar.getByRole('button', { name: 'Reproducir música' }).click();
  await bar.getByRole('button', { name: 'Canción siguiente' }).click(); await bar.getByRole('button', { name: 'Canción anterior' }).click(); await bar.getByRole('button', { name: 'Abrir la aplicación de música' }).click();
  expect(await orders(page)).toEqual(['Music.toggle', 'Music.toggle', 'Music.next', 'Music.previous', 'Music.open']);
  await tell(page, 'Music', { allowed: true, playing: false }); await expect(bar).toContainText('No suena nada'); await bigText(page); await fits(page, 'texto al doble'); expect(errors).toEqual([]);
});

test('sin permiso, la guía explica cómo darlo', async ({ page }, info) => {
  await native(page, { Timer: timer, Music: music({ allowed: false, playing: false }) }); await page.goto('/'); await begin(page, DAY);
  await shot(page, info, '11-musica-sin-permiso'); await page.getByRole('button', { name: 'Cómo se activa' }).click(); await shot(page, info, '12-musica-guia');
  await page.getByRole('button', { name: 'Dar permiso' }).click(); await page.getByRole('button', { name: 'Información de la app' }).click(); expect(await orders(page)).toEqual(['Music.allow', 'Music.details']);
  await tell(page, 'Music', { allowed: true, playing: true, title: 'Canción', artist: 'Grupo' }); await page.getByRole('button', { name: 'Listo, ya está activado' }).click();
  await expect(page.getByRole('dialog')).toBeHidden(); await expect(page.getByRole('region', { name: 'Música' })).toContainText('Canción');
});

test('en la web no hay control de la música', async ({ page }) => { await page.goto('/'); await begin(page, DAY); await expect(page.getByRole('timer')).toBeVisible(); await expect(page.getByRole('region', { name: 'Música' })).toHaveCount(0); });

const playing = { allowed: true, playing: true, title: 'Canción', artist: 'Grupo' };
const at = (page: Page) => page.evaluate(() => Date.now());
/** Dónde está la línea, de 0 a 100, y si ocupa todo el alto de la barra. */
const line = (page: Page) => page.getByRole('progressbar', { name: 'Avance de la canción' }).evaluate((e) => { const l = e.getBoundingClientRect(), b = e.parentElement!.getBoundingClientRect(); return { x: Math.round((100 * l.width) / b.width), whole: l.top === b.top && l.bottom === b.bottom }; });
const x = (page: Page) => expect.poll(async () => (await line(page)).x);

test('T21-C1 · la línea avanza mientras suena y se para en pausa', async ({ page }) => {
  await page.clock.install(); await native(page, { Timer: timer, Music: music({ allowed: true, playing: false }) }); await page.goto('/'); await begin(page, DAY); const say = async (o: object) => tell(page, 'Music', { ...playing, progress: { position: 60_000, at: await at(page), speed: 1, duration: 240_000, ...o } });
  await say({}); await x(page).toBe(25); expect((await line(page)).whole).toBe(true); await page.clock.runFor(60_000); await x(page).toBe(50); await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '50');
  await say({ position: 120_000, speed: 0 }); await page.clock.runFor(60_000); await x(page).toBe(50); await say({ position: 0 }); await x(page).toBeLessThanOrEqual(1);
  // Un aviso que llega tarde dice de cuándo es, y al acabar no se sale de la barra.
  await say({ position: 0, at: (await at(page)) - 120_000 }); await x(page).toBe(50); await page.clock.runFor(400_000); await x(page).toBe(100); await fits(page, 'al final');
});

test('T21-C3 · a la izquierda de la línea no se ve el fondo y a la derecha sí, y todo se lee', async ({ page }, info) => {
  test.slow(); await page.setViewportSize({ width: 393, height: 852 }); const song = { ...playing, progress: { position: 100_000, at: 0, speed: 0, duration: 200_000 } }; await native(page, { Timer: timer, Music: music(song) }); await page.goto('/'); await begin(page, DAY); const bar = page.getByRole('region', { name: 'Música' });
  for (const t of THEMES) {
    await page.evaluate((id) => localStorage.setItem('gym.tema', id), t.id); await page.reload(); await x(page).toBe(50); await page.evaluate(async () => { const i = new Image(); i.src = getComputedStyle(document.documentElement).getPropertyValue('--art').slice(4, -1).replace(/["']/g, ''); await i.decode(); });
    const b = (await bar.boundingBox())!, tone = async (from: number) => { const png = (await page.screenshot({ clip: { x: b.x + b.width * from, y: b.y + 1, width: b.width * 0.4, height: 5 } })).toString('base64'); return page.evaluate(async (s) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); return Math.max(...g.getImageData(0, 0, c.width, c.height).data.filter((_, k) => k % 4 < 3)); }, png); };
    expect(await tone(0.02), `${t.name}: opaca`).toBe(0); expect(await tone(0.55), `${t.name}: transparente`).toBeGreaterThan(12); await shot(page, info, `150-avance-${t.id}`);
    await tell(page, 'Music', { ...song, progress: { ...song.progress, position: 0 } }); await x(page).toBeLessThanOrEqual(1);
    expect(await worst(page, bar.locator('small')), `${t.name}: el grupo`).toBeGreaterThanOrEqual(4.5); await bar.locator('small').evaluate((e) => { e.style.visibility = 'hidden'; }); expect(await worst(page, bar.locator('p')), `${t.name}: la canción`).toBeGreaterThanOrEqual(4.5);
  }
});

test('T21-C4 · sin saber cuánto dura lo que suena, la barra se queda opaca y sin línea', async ({ page }) => {
  await native(page, { Timer: timer, Music: music(playing) }); await page.goto('/'); await begin(page, DAY); const bar = page.getByRole('region', { name: 'Música' }); await expect(bar).toContainText('Canción'); await expect(page.getByRole('progressbar')).toHaveCount(0); expect(await bar.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(0, 0, 0)');
});

/** Lo que queda encima y debajo de los botones, y si la barra llega al borde de la pantalla. `inset` es lo que Android guarda para la navegación. */
const gaps = (page: Page, inset: number) => page.evaluate((px) => {
  document.documentElement.style.setProperty('--safe-area-inset-bottom', `${px}px`); const bar = document.querySelector('ui-music section')!, b = bar.getBoundingClientRect(), l = [...bar.querySelectorAll(':scope > button')].map((e) => e.getBoundingClientRect());
  return { above: Math.min(...l.map((r) => r.top)) - b.top, below: b.bottom - Math.max(...l.map((r) => r.bottom)), whole: b.bottom === innerHeight };
}, inset);
const STATES = [{ allowed: true, playing: true, title: 'Canción', artist: 'Grupo' }, { allowed: true, playing: false }];

test('T22-C1 · con gestos, los botones de la música tienen el mismo espacio encima y debajo', async ({ page }, info) => {
  await native(page, { Timer: timer, Music: music(playing) }); await page.goto('/'); await begin(page, DAY);
  for (const s of STATES) { await tell(page, 'Music', s); await expect(page.getByRole('region', { name: 'Música' })).toContainText(s.title ?? 'No suena nada'); for (const inset of [0, 16, 24, 32]) { const g = await gaps(page, inset); expect(g.below, `${inset} px`).toBeCloseTo(g.above, 0); expect(g.above).toBeLessThanOrEqual(12); expect(g.whole).toBe(true); } }
  await tell(page, 'Music', playing); await gaps(page, 24); await shot(page, info, '160-musica-gestos');
});

test('T22-C2 · con los tres botones de Android, los de la música quedan por encima', async ({ page }) => {
  await native(page, { Timer: timer, Music: music(playing) }); await page.goto('/'); await begin(page, DAY);
  for (const s of STATES) { await tell(page, 'Music', s); await expect(page.getByRole('region', { name: 'Música' })).toContainText(s.title ?? 'No suena nada'); for (const inset of [40, 48, 56]) { const g = await gaps(page, inset); expect(g.below, `${inset} px`).toBeCloseTo(g.above + inset, 0); expect(g.whole).toBe(true); } }
});
