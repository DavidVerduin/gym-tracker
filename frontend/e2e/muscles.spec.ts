import { expect, Page, test } from '@playwright/test';
import { MUSCLES } from '@shared/src/muscles.js';
import { run, serveShared } from './account';
import { bigText, errorsOf, fits, shot, uncut } from './helpers';
import { begin, card, type Row } from './session';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name }), MONDAY = new Date('2026-06-15T16:00:00Z'), DAY = 86_400_000, id = (name: string) => Object.keys(MUSCLES).find((m) => MUSCLES[m] === name)!;
const PUSH: Row[] = [['c-barbell-bench-press-medium-grip', '60000:10:;60000:10:;60000:10:'], ['c-standing-military-press', '35000:10:;35000:10:']], PULL: Row[] = [['c-pullups', ':8:;:8:;:8:'], ['c-seated-cable-rows', '45000:12:']], LEGS: Row[] = [['c-barbell-squat', '80000:8:;80000:8:'], ['c-crunches', ':15:;:15:;:15:']];
/** Un lunes, con un grupo de estas sesiones ya preparado. */
async function week(page: Page, ...list: [string, Row[]][]) {
  await page.clock.setFixedTime(MONDAY); await page.goto('/'); await serveShared(page);
  await run(page, [{ do: 'create', entity: 'program', id: 'grupo', fields: { name: 'Mi semana', order: 0, perWeek: list.length } }, ...list.flatMap(([name, rows], i) => [{ do: 'create' as const, entity: 'template', id: `tpl${i}`, fields: { name, order: i, program: 'grupo' } }, ...rows.map(([exercise, plan], k) => ({ do: 'create' as const, entity: 'titem', id: `tpl${i}-${k}`, fields: { template: `tpl${i}`, exercise, order: k, plan } }))])]);
}
async function add(page: Page, name: string) { const box = page.getByRole('dialog', { name: 'Añadir ejercicios' }); await box.getByRole('searchbox').fill(name); await box.getByRole('listitem').first().getByRole('button').click(); await expect(box.getByRole('listitem').first()).toContainText('Añadido'); await button(page, 'Listo').click(); await expect(box).toHaveCount(0); }
/** Lo que dice el texto de cada músculo, después de comprobar que el dibujo dice lo mismo. */
async function said(page: Page) {
  const r = await page.locator('week-muscles').evaluate((e) => ({
    drawn: Object.fromEntries([...e.querySelectorAll('path[data-m]')].map((p) => [p.getAttribute('data-m')!, [p.getAttribute('class')!, getComputedStyle(p).fill]])), key: Object.fromEntries([...e.querySelectorAll('h3 i')].map((i) => [i.className, getComputedStyle(i).backgroundColor])),
    text: [...e.querySelectorAll('section')].flatMap((s) => [...s.querySelectorAll('li')].map((l) => [l.getAttribute('data-m')!, s.querySelector('i')!.className, l.textContent!.trim()])),
  }));
  expect(r.text.map(([m]) => m).sort(), 'cada músculo sale una vez en el texto').toEqual(Object.keys(MUSCLES).sort()); expect(Object.keys(r.drawn).sort(), 'y está en el dibujo').toEqual(Object.keys(MUSCLES).sort());
  for (const [m, group, text] of r.text) { expect(r.drawn[m][0], text).toBe({ here: 'l2', other: 'l1' }[group] ?? 'l0'); expect(r.drawn[m][1], `${text}: el color de la leyenda`).toBe(r.key[group]); }
  return Object.fromEntries(['here', 'other', 'missing', 'none'].map((g) => [g, r.text.filter((x) => x[1] === g).map((x) => x[2])]));
}

test('T15-C2 · añadir o quitar un ejercicio cambia los colores al momento, y el texto dice lo mismo', async ({ page }, info) => {
  const errors = errorsOf(page); await week(page, ['Empuje', PUSH], ['Tirón', PULL]); await begin(page, [['c-crunches', ':15:', 1]], { id: 'domingo', start: MONDAY.getTime() - DAY, end: MONDAY.getTime() - DAY + 1 }); await begin(page, [['c-plank', '::45;::45', 2]], { id: 'lunes', start: MONDAY.getTime() - 9_000_000, end: MONDAY.getTime() - 8_000_000 });
  await page.goto('/preparar/tpl0'); expect(await said(page)).toEqual({ here: ['Pecho 3 series', 'Hombros 3,5 series (4 en la semana)', 'Tríceps 2,5 series'], other: ['Dorsales 3,5 previstas', 'Espalda media 2,5 previstas', 'Bíceps 2 previstas', 'Abdominales 2 hechas'], missing: ['Cuádriceps', 'Isquiotibiales', 'Glúteos', 'Gemelos'], none: expect.any(Array) });
  await page.locator('week-muscles').scrollIntoViewIfNeeded(); await shot(page, info, '100-musculos'); await page.locator('week-muscles section').last().scrollIntoViewIfNeeded(); await shot(page, info, '101-musculos-texto'); await page.emulateMedia({ colorScheme: 'dark' }); await page.locator('week-muscles h2').scrollIntoViewIfNeeded(); await said(page); await shot(page, info, '104-musculos-oscuro'); await page.emulateMedia({ colorScheme: 'light' });
  await button(page, 'Añadir ejercicio').click(); await add(page, 'sentadilla con barra'); let now = await said(page); expect(now.here).toContain('Cuádriceps 3 series'); expect(now.here).toContain('Glúteos 1,5 series'); expect(now.missing).toEqual([]);
  await card(page, 'Press de banca').locator('.open').click(); await button(page, 'Quitar ejercicio').click(); await expect(card(page, 'Press de banca')).toHaveCount(0); now = await said(page); expect(now.missing).toEqual(['Pecho']); expect(now.here).toContain('Hombros 2 series (2,5 en la semana)'); await button(page, 'Deshacer').click(); await expect(card(page, 'Press de banca')).toHaveCount(1); expect((await said(page)).missing).toEqual([]);
  await bigText(page); await fits(page); await uncut(page); expect(errors).toEqual([]);
});

test('T15-C4 · al aceptar, el aviso nombra los grupos que faltan y deja continuar con un toque', async ({ page }, info) => {
  const errors = errorsOf(page); await week(page, ['Empuje', PUSH], ['Tirón', PULL]); await page.goto('/grupo/grupo'); await page.getByRole('link', { name: /Empuje/ }).click(); await button(page, 'Listo').click(); const box = page.getByRole('dialog', { name: 'Esta semana te faltan' });
  await expect(box.locator('.gone')).toHaveText('Cuádriceps, Isquiotibiales, Glúteos, Abdominales, Gemelos'); await shot(page, info, '102-aviso'); await box.getByRole('button', { name: 'Seguir así' }).click(); await expect(page).toHaveURL(/\/grupo\/grupo/); await expect(page.getByRole('link', { name: /Empuje/ })).toBeVisible();
  // También se puede arreglar desde el aviso: se ofrecen primero los que trabajan lo que falta.
  await page.getByRole('link', { name: /Tirón/ }).click(); await button(page, 'Listo').click(); await box.getByRole('button', { name: 'Añadir ejercicio' }).click(); await expect(box).toHaveCount(0); await expect(page.getByRole('dialog', { name: 'Añadir ejercicios' })).toBeVisible(); await add(page, 'sentadilla con barra'); await button(page, 'Listo').click();
  const one = page.getByRole('dialog', { name: 'Esta semana te falta' }); await expect(one.locator('.gone')).toHaveText('Abdominales'); await bigText(page); await fits(page); await uncut(page); await one.getByRole('button', { name: 'Elegir qué músculos vigila' }).click(); const watch = page.getByRole('dialog', { name: 'Músculos que vigilar' }); await fits(page); await uncut(page); await watch.getByRole('button', { name: 'Abdominales' }).click(); await watch.getByRole('button', { name: 'Listo' }).click(); await button(page, 'Listo').click(); await expect(page).toHaveURL(/\/grupo\/grupo/); await expect(page.locator('dialog[open]')).toHaveCount(0); expect(errors).toEqual([]);
});

test('T15-C6 · con la semana completa no sale ningún aviso', async ({ page }) => {
  await week(page, ['Empuje', PUSH], ['Tirón', PULL], ['Pierna', LEGS]); await page.goto('/grupo/grupo');
  for (const name of ['Empuje', 'Tirón', 'Pierna']) { await page.getByRole('link', { name: new RegExp(name) }).click(); await expect(page.locator('week-muscles')).toBeVisible(); expect((await said(page)).missing).toEqual([]); await button(page, 'Listo').click(); await expect(page.getByRole('heading', { name: 'Sesiones', exact: true })).toBeVisible(); await expect(page.locator('dialog[open]')).toHaveCount(0); }
});

test('se elige qué músculos vigila el aviso, y lo recuerda', async ({ page }, info) => {
  await week(page, ['Empuje', PUSH], ['Tirón', PULL], ['Pierna', LEGS]); await page.goto('/ajustes'); const list = page.getByRole('dialog', { name: 'Músculos que vigilar' }), row = button(page, /^Músculos que vigilar/), chip = (name: string) => list.getByRole('button', { name, exact: true }); await expect(row).toContainText('11 de 17'); await row.click(); await expect(list.locator('[aria-pressed=true]')).toHaveCount(11);
  await list.evaluate((e) => { for (const b of e.querySelectorAll('button')) if (['Pecho', 'Cuello'].includes(b.textContent!)) b.click(); }); await expect(chip('Cuello')).toHaveAttribute('aria-pressed', 'true'); await expect(chip('Pecho')).toHaveAttribute('aria-pressed', 'false'); await expect(list.locator('[aria-pressed=true]')).toHaveCount(11); await shot(page, info, '103-vigilar');
  await page.goto('/preparar/tpl0'); expect((await said(page)).missing).toEqual(['Cuello']); await button(page, 'Listo').click(); await expect(page.locator('dialog .gone')).toHaveText('Cuello');
  await page.goto('/ajustes'); await row.click(); await expect(chip('Cuello')).toHaveAttribute('aria-pressed', 'true'); for (const b of await list.locator('[aria-pressed=true]').allTextContents()) await chip(b).click(); await expect(list.locator('[aria-pressed=true]')).toHaveCount(0); await list.getByRole('button', { name: 'Listo' }).click(); await expect(row).toContainText('Ninguno'); await page.goto('/preparar/tpl0'); expect((await said(page)).missing).toEqual([]); await button(page, 'Listo').click(); await expect(page).toHaveURL(/\/preparar$/); expect(id('Cuello')).toBe('neck');
});
