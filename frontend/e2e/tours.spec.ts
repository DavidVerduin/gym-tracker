import { expect, test, type Page } from '@playwright/test';
import { THEMES } from '@shared/src/themes.js';
import { TOURS } from '@shared/src/tours.js';
import { enter, newAdmin, newInvite, run, serveShared } from './account';
import { fixes, phone, walk } from './carrera';
import { a11y, bigText, errorsOf, fits, uncut } from './helpers';
import { keepRoute, maps, trip } from './mapa';
import { begin, DAY } from './session';

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true }), box = (p: Page) => p.locator('ui-tour dialog[open]'), title = (p: Page) => box(p).getByRole('heading'), tour = (id: string) => TOURS.find((t) => t.id === id)!;
/** Como si nunca hubieran salido: el resto de pruebas empieza con todos vistos. */
const forget = (p: Page) => p.evaluate(() => localStorage.removeItem('gym.tutoriales'));
/** El de esta pantalla ya había salido: se ha mirado y no se enseña. */
const quiet = async (p: Page, id: string) => { await expect(p.locator('ui-tour')).toHaveAttribute('data-over', id); await expect(box(p)).toHaveCount(0); };
const SQUAT = 'c-barbell-squat', TREAD = 'c-running-treadmill';
/** Las pantallas que no necesitan nada más que abrirlas, con los datos de `fill`. */
const PAGES: [id: string, url: string][] = [['inicio', '/'], ['hecha', '/hecha/dia-1'], ['otro-dia', '/otro-dia'], ['cardio', '/cardio'], ['apuntar-cardio', `/cardio/${TREAD}`], ['sesiones', '/sesiones'], ['corregir', '/sesion/dia-1'], ['preparar', '/preparar'], ['preparar-una', '/preparar/empuje'], ['grupo', '/grupo/semana'], ['progreso', '/progreso'], ['un-ejercicio', `/progreso/${SQUAT}`], ['analisis', '/analisis?grupo=semana'], ['ajustes', '/ajustes'], ['cuenta', '/cuenta'], ['ejercicios', '/ejercicios'], ['mapas', '/mapas'], ['ruta', '/ruta/una-ruta']];

/** Deja algo que enseñar en cada pantalla. */
async function fill(p: Page) {
  await maps(p); await p.goto('/ajustes'); await serveShared(p); const now = Date.now(), day = 86_400_000;
  await run(p, [
    { do: 'create', entity: 'program', id: 'semana', fields: { name: 'Mi semana', order: 0, perWeek: 3 } }, { do: 'create', entity: 'template', id: 'empuje', fields: { name: 'Empuje', order: 0, program: 'semana' } }, { do: 'create', entity: 'titem', id: 'empuje-0', fields: { template: 'empuje', exercise: SQUAT, order: 0, plan: '80000:8:;80000:8:' } },
  ]);
  await begin(p, [[SQUAT, '80000:8:;80000:8:', 2], [TREAD, 'd5000t1800', 1]], { id: 'dia-1', name: 'Pierna', start: now - 2 * day, end: now - 2 * day + 3_600_000 }); await keepRoute(p, 'una-ruta', trip(), { start: now - 3 * day });
}
/** Dónde ha quedado cada cosa en este paso. */
const spot = (p: Page, at: string) => p.evaluate((at) => {
  const r = (e: Element) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }, d = document.querySelector('ui-tour dialog')!, e = [...document.querySelectorAll(at)].find((x) => x.checkVisibility() && x.getBoundingClientRect().width)!, it = r(e);
  const hidden = [...document.querySelectorAll('ui-nav:not(.inline) nav, footer, ui-music section, exercise-sheet, exercise-sheet .act')].filter((o) => o.checkVisibility() && !o.contains(e) && !e.contains(o)).map(r).filter((o) => (it.l + it.r) / 2 > o.l && (it.l + it.r) / 2 < o.r && [it.t + 4, (it.t + it.b) / 2, it.b - 4].some((y) => y > o.t && y < o.b)).length;
  return { it, hole: r(d.querySelector('i')!), tip: r(d.querySelector('section')!), hidden, w: innerWidth, h: innerHeight };
}, at);
/** Recorre el tutorial que está abierto. Comprueba cada paso y devuelve los que han salido. */
async function follow(p: Page, id: string, name = '') {
  const out: string[] = [], all = tour(id).steps; await expect(box(p), id).toBeVisible();
  for (let i = 0; i < all.length; i++) {
    const text = (await title(p).textContent())!, step = all.find((s) => s.title === text); expect(step, `${id}: «${text}»`).toBeTruthy(); await expect(box(p)).toContainText(step!.text); out.push(text);
    await expect(async () => {
      const { it, hole, tip, hidden, w, h } = await spot(p, step!.at), what = `${id} · ${text} ${JSON.stringify({ it, tip, w, h })}`;
      expect(tip.l >= 0 && tip.t >= 0 && tip.r <= w && tip.b <= h, `el texto cabe: ${what}`).toBe(true); expect(it.t >= -1 && it.b <= h + 1 && it.l >= -1 && it.r <= w + 1, `se ve entero: ${what}`).toBe(true); expect(hidden, `no lo tapa otra cosa: ${what}`).toBe(0);
      expect(tip.r <= it.l || tip.l >= it.r || tip.b <= it.t || tip.t >= it.b, `no lo tapa el texto: ${what}`).toBe(true); expect(hole.l <= it.l + 3 && hole.t <= it.t + 3 && hole.r >= it.r - 3 && hole.b >= it.b - 3, `lo señala: ${what}`).toBe(true);
    }).toPass({ timeout: 5000 });
    await fits(p, `${id}, ${text}`); if (name) await p.screenshot({ path: `test-results/shots/${name}-${id}-${i + 1}-${test.info().project.name}.png` });
    const next = box(p).getByRole('button', { name: /^(Siguiente|Entendido)$/ }), end = (await next.textContent()) === 'Entendido'; await next.click(); if (end) break; await expect(title(p)).not.toHaveText(text);
  }
  await expect(box(p)).toHaveCount(0); return out;
}
const titles = (id: string, ...but: string[]) => tour(id).steps.map((s) => s.title).filter((t) => !but.includes(t));

for (const [part, list] of [['primera', PAGES.slice(0, 9)], ['segunda', PAGES.slice(9)]] as const) {
  test(`T39-C1 · cada pantalla lo enseña la primera vez, y no vuelve a salir (${part} mitad)`, async ({ page }) => {
    const errors = errorsOf(page); await fill(page); await forget(page);
    for (const [id, url] of list) { await page.goto(url); await expect(title(page), id).toHaveText(tour(id).steps.find((s) => s.title !== 'Se sube solo')!.title); await box(page).getByRole('button', { name: /^(Saltar|Entendido)$/ }).click(); await expect(box(page)).toHaveCount(0); }
    for (const [id, url] of list) { await page.goto(url); await quiet(page, id); } expect(errors).toEqual([]);
  });
}

test('T39-C1 · se guarda aunque se cierre a mitad, y al volver sin recargar tampoco sale', async ({ page }) => {
  await fill(page); await forget(page); await page.goto('/progreso'); await expect(box(page)).toBeVisible(); await page.reload(); await quiet(page, 'progreso');
  await page.getByRole('link', { name: 'Preparar' }).click(); await expect(title(page)).toHaveText('Prepara una sesión'); await button(page, 'Saltar').click(); await page.getByRole('link', { name: 'Progreso' }).click(); await quiet(page, 'progreso'); await page.getByRole('link', { name: 'Preparar' }).click(); await quiet(page, 'preparar');
});

test('T39-C2 · se salta en cualquier paso, con «Atrás», con Escape y todos de una vez', async ({ page }) => {
  await page.goto('/'); await forget(page); await page.goto('/ajustes'); await expect(title(page)).toHaveText('Tus colores'); await button(page, 'Saltar').click(); await quiet(page, 'ajustes').catch(() => {}); await expect(box(page)).toHaveCount(0);
  // A mitad, también. En el último paso solo queda «Entendido».
  await page.goto('/preparar'); await button(page, 'Siguiente').click(); await expect(title(page)).toHaveText('Junta las que repites'); await button(page, 'Saltar').click(); await expect(box(page)).toHaveCount(0);
  await page.goto('/ejercicios'); await expect(box(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(box(page)).toHaveCount(0); await expect(page).toHaveURL('/ejercicios');
  // El «Atrás» de Android cierra el tutorial y no la pantalla.
  await page.goto('/otro-dia'); await expect(box(page)).toBeVisible(); expect(await page.evaluate(() => (window as unknown as { gymBack: () => boolean }).gymBack())).toBe(true); await expect(box(page)).toHaveCount(0); await expect(page).toHaveURL('/otro-dia');
  await page.goto('/progreso'); await button(page, 'Saltar todos').click(); await expect(box(page)).toHaveCount(0); await expect(page.getByText('No saldrán más. En Ajustes puedes volver a verlos')).toBeVisible();
  for (const [id, url] of [['progreso', '/progreso'], ['cardio', '/cardio'], ['sesiones', '/sesiones'], ['inicio', '/']]) { await page.goto(url); await quiet(page, id); }
});

/** El móvil más pequeño y el normal, o el ordenador. */
const SIZES = () => (test.info().project.name === 'pc' ? [[1280, 800]] : [[320, 568], [390, 844]]);
for (const [part, list] of [['primera', PAGES.slice(0, 9)], ['segunda', PAGES.slice(9)]] as const) {
  test(`T39-C3 · cada paso señala algo que se ve y no lo tapa, con datos (${part} mitad)`, async ({ page }) => {
    test.slow(); await fill(page);
    for (const [width, height] of SIZES()) { await page.setViewportSize({ width, height }); await forget(page); for (const [id, url] of list) { await page.goto(url); expect(await follow(page, id, `230-${width}`), id).toEqual(titles(id, 'Se sube solo', 'Tus dispositivos')); } }
  });
}

test('T39-C3 · sin datos solo salen los pasos que tienen algo que señalar', async ({ page }) => {
  test.slow(); await maps(page); await page.goto('/ajustes');
  for (const [width, height] of SIZES()) {
    await page.setViewportSize({ width, height }); await forget(page);
    for (const [id, but] of [['inicio', []], ['otro-dia', []], ['cardio', ['Lo de siempre']], ['sesiones', ['Lo que has hecho']], ['preparar', []], ['progreso', ['Cada ejercicio']], ['ajustes', []], ['cuenta', ['Se sube solo', 'Tus dispositivos']], ['ejercicios', []], ['mapas', []]] as [string, string[]][]) { await page.goto(PAGES.find((x) => x[0] === id)![1]); expect(await follow(page, id), id).toEqual(titles(id, ...but)); }
    // Y si no hay nada que señalar, espera: saldrá el día que lo haya.
    for (const url of ['/analisis', '/hecha/ninguna', `/progreso/${SQUAT}`]) { await page.goto(url); await page.waitForTimeout(1200); await expect(box(page)).toHaveCount(0); } expect(await page.evaluate(() => localStorage.getItem('gym.tutoriales'))).not.toMatch(/analisis|hecha|un-ejercicio/);
  }
});

test('T39-C3 · en la sesión: los ejercicios, la ficha y el buscador', async ({ page }) => {
  test.slow(); await phone(page); await page.goto('/ajustes'); await begin(page, DAY).catch(() => {}); // aquí no se ve la lista: basta con guardarla
  for (const [width, height] of SIZES()) {
    await page.setViewportSize({ width, height }); await forget(page); await page.goto('/'); expect(await follow(page, 'sesion', `230-${width}`)).toEqual(titles('sesion'));
    // La lista vuelve a donde estaba.
    expect(await page.locator('page-session main > ul').evaluate((e) => e.scrollTop)).toBe(0);
    await page.locator('session-card .open').first().click(); expect(await follow(page, 'ficha', `230-${width}`)).toEqual(titles('ficha')); await button(page, 'Cerrar').click();
    await page.getByRole('button', { name: 'Añadir ejercicio' }).click(); expect(await follow(page, 'anadir', `230-${width}`)).toEqual(titles('anadir')); await button(page, 'Listo').click(); await quiet(page, 'sesion');
  }
});

test('T39-C3 · antes de salir a correr', async ({ page }) => {
  await maps(page); await phone(page); await page.goto('/'); await button(page, 'Salir a correr').click(); await expect(button(page, 'Empezar')).toBeVisible();
  for (const [width, height] of SIZES()) { await page.setViewportSize({ width, height }); await forget(page); await page.reload(); expect(await follow(page, 'correr', `230-${width}`)).toEqual(titles('correr')); }
});

test('T39-C3 · en la cuenta, en las cuentas de la casa y en una invitación', async ({ page, browser }) => {
  const a = newAdmin(); await enter(page, a); for (const [width, height] of SIZES()) { await page.setViewportSize({ width, height }); await forget(page); await page.goto('/cuenta'); await expect(page.getByRole('heading', { name: 'Dispositivos con acceso' })).toBeVisible(); expect(await follow(page, 'cuenta', `230-${width}`)).toEqual(titles('cuenta', 'Entra o crea la tuya')); await page.goto('/cuentas'); expect(await follow(page, 'cuentas', `230-${width}`)).toEqual(titles('cuentas')); }
  const guest = await (await browser.newContext()).newPage(); await guest.goto('/'); await forget(guest); await guest.goto(`/invitacion#${newInvite()}`); expect(await follow(guest, 'invitacion', '230-0')).toEqual(titles('invitacion')); await guest.context().close();
});

test('T39-C4 · lo que está en marcha sigue: el cronómetro y la música', async ({ page }) => {
  await phone(page); await page.goto('/ajustes'); await begin(page, DAY).catch(() => {}); await forget(page); await page.goto('/'); await expect(title(page)).toHaveText('Apunta con un toque'); await button(page, 'Saltar').click(); await button(page, 'Iniciar').click(); await expect(button(page, 'Pausa')).toBeVisible();
  // Y no deja nada en la página: ni una pantalla vacía debajo.
  await expect(page.locator('ui-tour')).toBeAttached(); expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  // Otra vez, con el reloj corriendo.
  await forget(page); await page.reload(); await expect(box(page)).toBeVisible(); const time = () => page.getByRole('timer', { includeHidden: true }).getAttribute('aria-label'), was = await time(); await expect.poll(time).not.toBe(was); await expect(page.locator('ui-music section')).toContainText('Canción de prueba'); await button(page, 'Saltar').click(); await expect(button(page, 'Pausa')).toBeVisible();
});

test('T39-C4 · con una ruta en marcha no sale ninguno, y al terminarla sí', async ({ page }) => {
  await maps(page); await phone(page); await page.goto('/'); await button(page, 'Salir a correr').click(); await button(page, 'Empezar').click(); await expect(button(page, 'Pausar')).toBeVisible(); await forget(page); await walk(page, fixes({ metres: 1200 }));
  // Al volver a ella después de que Android la cierre, y en las demás pantallas.
  await page.reload(); await expect(button(page, 'Pausar')).toBeVisible(); await page.waitForTimeout(1500); await expect(box(page)).toHaveCount(0); await page.goto('/ajustes'); await page.waitForTimeout(1200); await expect(box(page)).toHaveCount(0); expect(await page.evaluate(() => localStorage.getItem('gym.tutoriales'))).toBeNull();
  await page.goto('/'); await button(page, 'Pausar').click(); await page.waitForTimeout(700); await button(page, 'Terminar').click(); await expect(page).toHaveURL(/\/ruta\//); await expect(title(page)).toHaveText('El color es el ritmo');
});

test('T39-C4 · no sale sobre la animación de inicio: espera a que acabe', async ({ browser }) => {
  const p = await (await browser.newContext({ reducedMotion: 'no-preference' })).newPage(); await p.addInitScript(() => { localStorage.removeItem('gym.tutoriales'); const w = window as unknown as { both: number }; w.both = 0; const look = () => { if (document.getElementById('inicio') && document.querySelector('ui-tour dialog[open]')) w.both++; requestAnimationFrame(look); }; look(); });
  await p.goto('/'); await expect(p.locator('#inicio')).toBeAttached(); await expect(title(p)).toHaveText('El cronómetro', { timeout: 15_000 }); await expect(p.locator('#inicio')).toHaveCount(0); expect(await p.evaluate(() => (window as unknown as { both: number }).both)).toBe(0); await p.context().close();
});

test('T39-C4 · si el tutorial no llega a cargarse, la aplicación sigue igual y sale otro día', async ({ page }) => {
  const errors = errorsOf(page); let lost = 0; await page.goto('/'); await forget(page);
  await page.route(/chunk-.*\.js/, async (r) => { const a = await r.fetch(); if (!(await a.text()).includes('tour-title')) return r.fulfill({ response: a }); lost++; return r.abort(); });
  await page.reload(); await expect.poll(() => lost).toBeGreaterThan(0); await button(page, 'Iniciar').click(); await expect(button(page, 'Pausa')).toBeVisible(); await expect(page.locator('ui-tour')).toHaveCount(0); expect(errors).toEqual([]);
  await page.unroute(/chunk-.*\.js/); await page.goto('/ajustes'); await expect(title(page)).toHaveText('Tus colores');
});

test('T39-C5 · se usa con el teclado y lo dice un lector de pantalla', async ({ page }) => {
  await page.goto('/ajustes'); await forget(page); await page.goto('/preparar'); const d = page.getByRole('dialog', { name: 'Prepara una sesión' }); await expect(d).toBeVisible(); await expect(d).toHaveAccessibleDescription(/en el gimnasio la empiezas/); await expect(button(page, 'Siguiente')).toBeFocused(); await expect(d).toContainText('1 de 3');
  await page.keyboard.press('Enter'); await expect(title(page)).toHaveText('Junta las que repites'); await expect(d.or(page.getByRole('dialog', { name: 'Junta las que repites' }))).toBeVisible(); await expect(box(page).locator('[aria-live=polite]')).toContainText('sabrás cuál toca'); await expect(button(page, 'Siguiente')).toBeFocused(); await page.keyboard.press('Enter'); await expect(title(page)).toHaveText('Todos los ejercicios'); await page.keyboard.press('Enter'); await expect(box(page)).toHaveCount(0);
});

test('T39-C5 · se lee en los seis temas y con el texto al doble', async ({ page }) => {
  test.slow(); await page.goto('/ajustes'); for (const { id } of THEMES) { await page.evaluate((t) => { localStorage.setItem('gym.tema', t); }, id); await forget(page); await page.goto('/preparar'); await expect(box(page)).toBeVisible(); await a11y(page, `tutorial en ${id}`); await page.screenshot({ path: `test-results/shots/231-${id}-${test.info().project.name}.png` }); }
  await bigText(page); await fits(page, 'texto al doble'); await uncut(page, 'texto al doble'); const { tip, w, h } = await spot(page, 'page-plan [aria-labelledby=mine] > .btn'); expect(tip.l >= 0 && tip.t >= 0 && tip.r <= w && tip.b <= h).toBe(true); for (const name of ['Saltar todos', 'Saltar', 'Siguiente']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
});

test('T39-C6 · desde Ajustes se pueden volver a ver', async ({ page }) => {
  await page.goto('/progreso'); await quiet(page, 'progreso'); await page.getByRole('link', { name: 'Ajustes' }).click(); await quiet(page, 'ajustes'); await page.getByRole('button', { name: /^Volver a ver los tutoriales/ }).click();
  // El primero, el de esta misma pantalla: así se ve que ha hecho algo.
  await expect(title(page)).toHaveText('Tus colores'); await button(page, 'Saltar').click(); await page.getByRole('link', { name: 'Progreso' }).click(); await expect(title(page)).toHaveText('Ponte una meta'); await button(page, 'Saltar').click(); await page.reload(); await quiet(page, 'progreso');
});
