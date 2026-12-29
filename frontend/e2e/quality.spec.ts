import { expect, Page, test } from '@playwright/test';
import { run, serveShared } from './account';
import { bigText, errorsOf, fits, shot, uncut } from './helpers';
import { begin, type Row } from './session';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }), DAY = 86_400_000, NOW = new Date('2026-06-15T16:00:00Z').getTime(), same = (n: number, s: string) => Array(n).fill(s).join(';');
const BENCH = 'c-barbell-bench-press-medium-grip', PRESS = 'c-standing-military-press', PULL = 'c-pullups', SQUAT = 'c-barbell-squat';
/** Lunes y jueves de las últimas semanas: el press de banca siempre igual, y lo demás mejorando. */
async function past(page: Page, weeks: number) {
  await page.clock.setFixedTime(NOW); await page.goto('/'); await serveShared(page);
  for (let k = weeks; k > 0; k--) for (const [ago, rows] of [[7 * k, [[BENCH, same(5, '60000:10:'), 5], [PRESS, same(4, `${50_000 - k * 2500}:8:`), 4], [SQUAT, same(10, `${120_000 - k * 5000}:5:`), 10]]], [7 * k - 3, [[BENCH, same(5, '60000:10:'), 5], [PULL, same(3, `:${12 - k}:`), 3]]]] as [number, Row[]][]) await begin(page, rows, { id: `dia${ago}`, name: `Hace ${ago}`, start: NOW - ago * DAY, end: NOW - ago * DAY + 3_600_000 });
}
/** Las observaciones, con sus datos. */
const notes = (page: Page) => page.locator('article').evaluateAll((l) => l.map((a) => [a.querySelector('h3')!.textContent!.trim(), ...[...a.querySelectorAll('li')].map((x) => [...x.children].map((y) => y.textContent!.trim()).filter(Boolean).join(' '))]));
const low = async (page: Page) => (await notes(page)).find(([t]) => t.startsWith('Por debajo')) ?? null, target = (page: Page) => page.getByRole('textbox', { name: /Tu objetivo/ });

test('T18-C4 · cambiar el objetivo cambia el análisis, y el valor inicial explica de dónde sale', async ({ page }, info) => {
  const errors = errorsOf(page); await past(page, 4); await page.goto('/progreso'); await page.getByRole('link', { name: 'Análisis de tus semanas' }).click(); await expect(page.locator('#about')).toHaveText('Media de 4 semanas, del 18 de mayo al 14 de junio.'); await expect(target(page)).toHaveValue('10');
  await expect.poll(() => notes(page)).toEqual([
    ['Sin ninguna serie', 'Abdominales'], ['Por debajo de 10 series a la semana', 'Espalda media 1,5 series', 'Bíceps 1,5 series', 'Dorsales 3 series', 'Isquiotibiales 5 series', 'Glúteos 5 series', 'Gemelos 5 series', 'Tríceps 7 series', 'Hombros 9 series'],
    ['Empujas bastante más de lo que tiras', 'Empujar 14 series', 'Tirar 3 series'], ['Todo en un solo día', 'Cuádriceps 10 series'], ['1 ejercicio sin mejorar', 'Press de banca con barra Mejor: 60 kg × 10. Última mejora el 18 may 2026, hace 7 sesiones'],
  ]);
  await expect(page.locator('[aria-labelledby=series] li').filter({ hasText: 'Pecho' })).toHaveText(/Pecho\s*10 series · 2 días/); await shot(page, info, '130-analisis'); await page.screenshot({ path: `test-results/shots/131-analisis-entero-${info.project.name}.png`, fullPage: true });
  await page.getByText('De dónde sale el 10').click(); await expect(page.getByText('Schoenfeld, Ogborn y Krieger, 2017')).toBeVisible(); await expect(page.getByText('una referencia y no una regla')).toBeVisible();
  // Con menos series por objetivo hay menos que señalar, y se recuerda.
  await target(page).fill('5'); await target(page).press('Enter'); await expect.poll(() => low(page)).toEqual(['Por debajo de 5 series a la semana', 'Espalda media 1,5 series', 'Bíceps 1,5 series', 'Dorsales 3 series']); await button(page, 'Menos tu objetivo').click(); await button(page, 'Menos tu objetivo').click(); await expect(target(page)).toHaveValue('3'); await expect.poll(() => low(page)).toEqual(['Por debajo de 3 series a la semana', 'Espalda media 1,5 series', 'Bíceps 1,5 series']);
  await page.reload(); await expect(target(page)).toHaveValue('3'); await expect.poll(async () => (await low(page))?.length).toBe(3); await expect(page.getByText('De dónde sale el 10')).toBeVisible();
  // Solo se miran los músculos que se vigilan.
  await button(page, 'Elegir qué músculos vigilar').click(); const box = page.getByRole('dialog', { name: 'Músculos que vigilar' }); for (const m of ['Espalda media', 'Bíceps', 'Abdominales']) await box.getByRole('button', { name: m }).click(); await box.getByRole('button', { name: 'Listo' }).click(); await expect.poll(async () => (await notes(page)).map(([t]) => t)).toEqual(['Empujas bastante más de lo que tiras', 'Todo en un solo día', '1 ejercicio sin mejorar']);
  await page.getByRole('link', { name: 'Press de banca con barra' }).click(); await expect(page.getByRole('heading', { name: 'Press de banca con barra', level: 1 })).toBeVisible(); expect(errors).toEqual([]);
});

test('con pocos datos lo dice, y un grupo se analiza desde el primer día', async ({ page }, info) => {
  await page.goto('/analisis'); await expect(page.locator('#about')).toContainText('Todavía no hay nada apuntado'); await past(page, 1);
  await run(page, [{ do: 'create', entity: 'program', id: 'grupo', fields: { name: 'Mi semana', order: 0, perWeek: 4 } }, ...([['Empuje', BENCH, '60000:10:'], ['Tirón', PULL, ':8:']] as const).flatMap(([name, exercise, s], i) => [{ do: 'create' as const, entity: 'template', id: `tpl${i}`, fields: { name, order: i, program: 'grupo' } }, { do: 'create' as const, entity: 'titem', id: `tpl${i}-0`, fields: { template: `tpl${i}`, exercise, order: 0, plan: same(5, s) } }])]);
  await page.goto('/analisis'); await expect(page.locator('#about')).toHaveText('Aún es pronto para sacar conclusiones: hacen falta dos semanas de datos y quedan 7 días.'); await expect(page.locator('article')).toHaveCount(0); await expect(target(page)).toHaveCount(0); await shot(page, info, '132-analisis-pronto');
  await page.goto('/grupo/grupo'); await page.getByRole('link', { name: 'Analizar el grupo' }).click(); await expect(page.locator('#about')).toHaveText('Mi semana, tal como está preparado: 4 sesiones por semana.'); await expect(button(page, 'Mi semana')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[aria-labelledby=series] li').filter({ hasText: 'Pecho' })).toHaveText(/Pecho\s*10 series · 2 días/); await expect.poll(async () => (await notes(page)).map(([t]) => t)).toEqual(['Sin ninguna serie', 'Por debajo de 10 series a la semana']); await shot(page, info, '133-analisis-grupo');
  await bigText(page); await fits(page); await uncut(page); await page.screenshot({ path: `test-results/shots/134-analisis-doble-${info.project.name}.png`, fullPage: true });
  await button(page, 'Lo hecho').click(); await expect(page.locator('#about')).toContainText('Aún es pronto'); const seen: string[] = []; page.on('framenavigated', (f) => seen.push(new URL(f.url()).pathname)); await page.getByRole('link', { name: 'Volver' }).click(); await expect(page.getByRole('button', { name: 'Duplicar grupo' })).toBeVisible(); expect(new Set(seen), 'vuelve al grupo sin pasar por Progreso').toEqual(new Set(['/grupo/grupo']));
  await page.goto('/analisis'); await page.getByRole('link', { name: 'Volver' }).click(); await expect(page, 'si se ha entrado directamente, va a Progreso').toHaveURL(/\/progreso$/);
});
