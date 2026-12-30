import { expect, Page, test } from '@playwright/test';
import { THEMES } from '@shared/src/themes.js';
import { errorsOf } from './helpers';
import { begin, DAY } from './session';

/** Todas las pantallas, y las que se abren sobre la sesión, con algo que se lee en ellas directamente sobre el fondo. Las de sesión necesitan una en marcha y otra terminada. */
const PATHS: [string, string][] = [['/', 'Ordenar'], ['/?anadir=1', '776 ejercicios'], ['/hecha/vieja', 'Resumen'], ['/preparar', 'Preparar'], ['/preparar/borrador?nueva=1', 'Añade los ejercicios'], ['/grupo/borrador?nuevo=1', 'Ponlas en el orden'], ['/ejercicios', '776 ejercicios'], ['/progreso', 'Progreso'], ['/progreso/c-barbell-squat', 'Sentadilla con barra'], ['/analisis', 'Análisis'], ['/ajustes', 'Ajustes'], ['/cuenta', 'Cuenta']];
async function data(page: Page) { await page.goto('/'); await begin(page, DAY.slice(0, 2), { id: 'vieja', end: Date.now() - 86_400_000, start: Date.now() - 90_000_000 }); await begin(page, DAY); }
async function go(page: Page, path: string, text: string) { await page.goto(path); await expect(page.locator('h1:not(.sr), p, button, li.first').filter({ hasText: text }).first()).toBeVisible(); await page.evaluate(async () => { const i = new Image(); i.src = getComputedStyle(document.documentElement).getPropertyValue('--art').slice(4, -1).replace(/["']/g, ''); await i.decode(); await document.fonts.ready; }); }
/** El fondo sin nada delante. El color liso de debajo se cambia por uno que no existe en la aplicación: si asoma, el fondo no cubre. */
async function alone(page: Page, clip?: { x: number; y: number; width: number; height: number }) { const s = await page.addStyleTag({ content: 'html{background:#f0f!important} app-root{visibility:hidden!important} app-root *{visibility:hidden!important}' }), png = (await page.screenshot({ clip })).toString('base64'); await s.evaluate((e) => (e as Element).remove()); return png; }
/** Qué parte de la pantalla es igual en las dos capturas, cuántos colores tiene la segunda y si asoma el color liso. */
const compare = (page: Page, a: string, b: string) => page.evaluate(async (list) => {
  const [x, y] = await Promise.all(list.map(async (s) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }));
  let same = 0, bare = 0; const tones = new Set<number>();
  for (let k = 0; k < y.length; k += 4) { if ([0, 1, 2].every((j) => Math.abs(x[k + j] - y[k + j]) <= 2)) same++; if (y[k] > 200 && y[k + 1] < 60 && y[k + 2] > 200) bare++; tones.add((y[k] << 16) | (y[k + 1] << 8) | y[k + 2]); }
  return { same: x.length === y.length ? same / (y.length / 4) : 0, bare, tones: tones.size };
}, [a, b]);

test('T19-C1 · el fondo se ve en todas las pantallas, las cubre enteras y no se mueve al desplazar', async ({ page }) => {
  test.slow(); const errors = errorsOf(page); await page.emulateMedia({ colorScheme: 'dark' }); await data(page);
  for (const [width, height] of [[360, 640], [412, 915], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    for (const [path, text] of PATHS) {
      const where = `${path} en ${width}×${height}`; await go(page, path, text); const seen = (await page.screenshot()).toString('base64'), back = await alone(page), r = await compare(page, seen, back);
      expect(r.bare, `${where}: sin cubrir`).toBe(0); expect(r.tones, `${where}: la imagen`).toBeGreaterThan(100); expect(r.same, `${where}: a la vista`).toBeGreaterThan(0.08);
      const moved = await page.evaluate(() => { const l = [document.scrollingElement!, ...document.querySelectorAll('main, main ul, .body')].filter((e) => e.scrollHeight > e.clientHeight + 40); for (const e of l) e.scrollTop = 1e6; return l.some((e) => e.scrollTop > 30); });
      if (path === '/ejercicios' || path.includes('anadir') || (path === '/' && height < 900)) expect(moved, `${where}: se desplaza`).toBe(true);
      const still = await alone(page); expect((await compare(page, back, still)).same, `${where}: quieto`).toBeGreaterThan(0.999);
      // El buscador se queda arriba: por el hueco que lo separa del filtro no asoma lo que pasa por debajo.
      const search = page.getByRole('searchbox'); if (moved && width < 480 && await search.isVisible()) { const s = (await search.boundingBox())!, clip = { x: s.x, y: Math.ceil(s.y + s.height) + 1, width: s.width, height: 7 }; expect((await compare(page, (await page.screenshot({ clip })).toString('base64'), await alone(page, clip))).same, `${where}: por debajo del buscador`).toBeGreaterThan(0.98); }
    }
  }
  expect(errors).toEqual([]);
});

/** El contraste de cada texto que va sobre el fondo con el punto de la imagen donde peor se lee, esté donde esté. */
const readable = (page: Page) => page.evaluate(async () => {
  type C = number[]; const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!;
  const parse = (s: string): C => { c.width = c.height = 1; g.clearRect(0, 0, 1, 1); g.fillStyle = s; g.fillRect(0, 0, 1, 1); const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (a: C, b: C): C => [0, 1, 2].map((j) => a[j] * a[3] + b[j] * (1 - a[3])).concat(1), lum = (p: C) => [0, 1, 2].map((j) => p[j] / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, j) => a + v * [0.2126, 0.7152, 0.0722][j], 0);
  const i = new Image(); i.src = getComputedStyle(document.documentElement).getPropertyValue('--art').slice(4, -1).replace(/["']/g, ''); await i.decode(); c.width = i.width; c.height = i.height; g.drawImage(i, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, set = new Set<number>(); for (let k = 0; k < d.length; k += 4) set.add((d[k] << 16) | (d[k + 1] << 8) | d[k + 2]); const tones = [...set].map((n) => [n >> 16, (n >> 8) & 255, n & 255, 1]);
  const out = new Map<string, number>(), walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement!; if (!n.textContent!.trim() || !e.checkVisibility({ visibilityProperty: true }) || e.closest('.sr, option, script, style, [disabled], [inert]')) continue;
    const veils: C[] = []; let on = true;
    for (let p: HTMLElement | null = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundImage.includes('/fondo/')) break; const b = parse(s.backgroundColor); if (b[3] === 1 || s.backgroundImage !== 'none') { on = false; break; } if (b[3]) veils.push(b); }
    if (!on) continue;
    const ink = parse(getComputedStyle(e).color); let min = 21; for (const t of tones) { const back = veils.reduceRight((acc, v) => over(v, acc), t), x = lum(over(ink, back)), y = lum(back); min = Math.min(min, (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)); }
    out.set(`${e.tagName.toLowerCase()} «${n.textContent!.trim().slice(0, 30)}»`, min);
  }
  return [...out];
});
for (const t of THEMES) test(`T19-C2 · en el tema ${t.name} se lee todo lo que va sobre el fondo`, async ({ page }, info) => {
  test.slow(); await data(page); await page.evaluate((id) => localStorage.setItem('gym.tema', id), t.id);
  for (const [path, text] of PATHS) {
    await go(page, path, text); expect(await page.evaluate(() => document.documentElement.dataset['theme'])).toBe(t.id); const l = await readable(page);
    expect(l.filter(([, r]) => r < 4.5).map(([s, r]) => `${s} ${r.toFixed(2)}`), `${path}: textos que no se leen`).toEqual([]); expect(l.map(([s]) => s).join(), `${path}: lo medido`).toContain(`«${text}`);
    await page.screenshot({ path: `test-results/shots/90-${t.id}-${path.replace(/\W+/g, '-')}-${info.project.name}.png` });
  }
});
