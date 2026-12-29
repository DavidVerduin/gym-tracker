import AxeBuilder from '@axe-core/playwright';
import { expect, Locator, Page, test, TestInfo } from '@playwright/test';

/** Captura para revisar y para el PR. Comprueba además que nada se sale por los lados y que no hay fallos de accesibilidad. */
export async function shot(page: Page, info: TestInfo, name: string) {
  await fits(page, name);
  await page.screenshot({ path: `test-results/shots/${name}-${info.project.name}.png` });
  await a11y(page, name);
}
export async function fits(page: Page, name = '') {
  const out = await page.evaluate(() => (document.documentElement.scrollWidth <= innerWidth ? [] : [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''} «${(e.textContent ?? '').trim().slice(0, 25)}» +${Math.round(e.getBoundingClientRect().right - innerWidth)}`).concat('la página es más ancha que la pantalla')));
  expect(out, `desbordamiento horizontal en ${name}`).toEqual([]);
}
/** Reglas WCAG 2.2 AA que se pueden comprobar de forma automática, y tamaño mínimo de lo que se toca. */
export async function a11y(page: Page, name = '') {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((x) => `${x.target} ${x.any[0]?.message ?? ''}`).join(' | ')}`), `accesibilidad en ${name}`).toEqual([]);
  const small = await page.locator('button:visible, a.btn:visible, input:visible:not([type=checkbox]):not([type=radio]), select:visible').evaluateAll((l) => l.map((e) => { const b = e.getBoundingClientRect(); return { h: Math.round(b.height), w: Math.round(b.width), t: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) }; }).filter((b) => b.h < 44 || b.w < 44));
  expect(small, `objetivos táctiles de menos de 44 px en ${name}`).toEqual([]);
}
/** Texto al doble, como quien lo amplía en su navegador. */
export async function bigText(page: Page) { await page.addStyleTag({ content: 'html{font-size:200%!important}' }); }
/** Fallos de consola de la página. */
export function errorsOf(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|WebKit encountered an internal error/.test(m.text())) errors.push(m.text()); });
  return errors;
}
/** Toca un campo y escribe, como una persona: `fill` no pasa por el toque. */
export async function retype(l: Locator, text: string) { await (test.info().project.use.hasTouch ? l.tap() : l.click()); await l.page().keyboard.type(text); }
/** Textos que no se ven enteros porque su caja los recorta. Lo que se puede desplazar no cuenta, ni el título de la canción, que se acorta a propósito. */
export async function uncut(page: Page, name = '') {
  const cut = await page.evaluate(() => {
    const out: string[] = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.parentElement!; if (!n.textContent!.trim() || !e.checkVisibility({ visibilityProperty: true }) || e.closest('.sr, option, script, style')) continue;
      const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (!b.width) continue;
      for (let p: HTMLElement | null = e; p; p = p.parentElement) {
        const s = getComputedStyle(p); if (/auto|scroll/.test(s.overflowY + s.overflowX)) break; if (s.textOverflow === 'ellipsis') break; if (s.overflowX === 'visible') continue;
        const c = p.getBoundingClientRect(); if (b.left < c.left - 1 || b.right > c.right + 1 || b.top < c.top - 1 || b.bottom > c.bottom + 1) { out.push(`${p.tagName.toLowerCase()} «${n.textContent!.trim().slice(0, 30)}»`); break; }
      }
    }
    return out;
  });
  expect(cut, `textos cortados en ${name}`).toEqual([]);
}
/** El peor contraste de un texto con lo que tiene detrás de verdad, foto incluida: se quita la letra y se mira cada punto. */
export async function worst(page: Page, l: Locator) {
  const ink = await l.evaluate((e) => { const c = getComputedStyle(e).color; (e as HTMLElement).style.color = 'transparent'; return c; }), shot = (await l.screenshot()).toString('base64'); await l.evaluate((e) => { (e as HTMLElement).style.color = ''; });
  return page.evaluate(async ([png, color]) => {
    const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.fillStyle = color; g.fillRect(0, 0, 1, 1);
    const lum = (d: ArrayLike<number>, k: number) => [0, 1, 2].map((j) => d[k + j] / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, j) => a + v * [0.2126, 0.7152, 0.0722][j], 0), text = lum(g.getImageData(0, 0, 1, 1).data, 0);
    g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let min = 21;
    for (let k = 0; k < d.length; k += 4) { const b = lum(d, k); min = Math.min(min, (Math.max(text, b) + 0.05) / (Math.min(text, b) + 0.05)); }
    return min;
  }, [shot, ink]);
}
