import { expect, Page, test } from '@playwright/test';
import { run } from './account';
import { bigText, errorsOf, fits, retype, shot, uncut } from './helpers';
import { music, native, timer } from './native';
import { begin, card, DAY, dump } from './session';

const BENCH = 'c-barbell-bench-press-medium-grip', bench = '60000:10:;60000:10:;60000:8:';
const sheet = (page: Page) => page.getByRole('dialog');
const open = async (page: Page, name: string) => { await card(page, name).locator('.open').click(); await expect(sheet(page)).toBeVisible(); };
/** Lo que hay en cada serie: «✓» si está hecha, y peso, repeticiones y segundos. */
const rows = async (page: Page, i = 0) => { const [items, sets] = await dump(page, 'item', 'set'), it = items.find((x) => x['id'] === `ses1-i${i}`)!, done = sets.filter((s) => s['item'] === it['id']); return (it['plan'] as string).split(';').map((p, k) => { const s = done.find((x) => x['slot'] === k); return s ? `✓${[s['weight'], s['reps'], s['secs']].map((n) => n ?? '').join(':')}` : p; }); };
const field = (page: Page, name: string) => sheet(page).getByRole('textbox', { name });

for (const [width, height] of [[360, 640], [393, 852], [412, 915]]) test(`T09-C1 · en ${width}×${height}, con la ficha abierta se siguen viendo el cronómetro y la música`, async ({ page }, info) => {
  const errors = errorsOf(page); await page.setViewportSize({ width, height }); await native(page, { Timer: timer, Music: music({ allowed: true, title: 'Canción', artist: 'Grupo', cover: '', playing: true }) }); await page.goto('/'); await begin(page, DAY); await open(page, 'Press de banca'); await shot(page, info, `60-ficha-${width}`);
  for (const l of [page.getByRole('timer'), page.getByRole('button', { name: 'Iniciar', exact: true }), page.getByRole('button', { name: 'Pausar música' }), sheet(page).getByRole('button', { name: /^Marcar todas/ })]) { await expect(l).toBeInViewport({ ratio: 1 }); await l.click({ trial: true }); }
  const s = (await sheet(page).boundingBox())!, clock = (await page.locator('ui-clock section').boundingBox())!, song = (await page.locator('ui-music section').boundingBox())!; expect(s.y).toBeGreaterThanOrEqual(clock.y + clock.height - 1); expect(s.y + s.height).toBeLessThanOrEqual(song.y + 1);
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); await expect(page.getByRole('button', { name: 'Pausa', exact: true })).toBeVisible(); await expect(sheet(page)).toBeVisible(); expect(errors).toEqual([]);
});

test('T09-C2 · un ejercicio completo igual que la última vez se apunta en tres toques', async ({ page }) => {
  await page.goto('/'); await begin(page, [[BENCH, bench]]); await page.evaluate(() => { (window as any).taps = 0; addEventListener('click', () => (window as any).taps++, true); });
  await card(page, 'Press de banca').locator('.open').click(); await sheet(page).getByRole('button', { name: 'Marcar todas hechas' }).click(); await expect(sheet(page).getByRole('button', { name: 'Todas hechas' })).toBeVisible(); await sheet(page).getByRole('button', { name: 'Cerrar' }).click();
  await expect(sheet(page)).toHaveCount(0); await expect(card(page, 'Press de banca')).toContainText('3 de 3'); expect(await rows(page)).toEqual(['✓60000:10:', '✓60000:10:', '✓60000:8:']); expect(await page.evaluate(() => (window as any).taps)).toBeLessThanOrEqual(3); await expect(card(page, 'Press de banca').locator('.open')).toBeFocused();
});

test('T09-C3 · «Todas» cambia todas las series; un número, solo esa', async ({ page }, info) => {
  await page.goto('/'); await begin(page, [[BENCH, bench, 1]]); await open(page, 'Press de banca'); await expect(sheet(page).getByRole('button', { name: 'Todas', exact: true })).toHaveAttribute('aria-pressed', 'true'); await expect(field(page, 'Repeticiones')).toHaveAttribute('placeholder', 'varios');
  const more = sheet(page).getByRole('button', { name: 'Más peso' }); await more.click(); await more.click(); await expect.poll(() => rows(page)).toEqual(['✓65000:10:', '65000:10:', '65000:8:']); await expect(field(page, 'Peso')).toHaveValue('65');
  await sheet(page).getByRole('button', { name: /^Serie 2/ }).click(); await sheet(page).getByRole('button', { name: 'Menos repeticiones' }).click(); await retype(field(page, 'Peso'), '70'); await field(page, 'Peso').press('Enter'); await expect.poll(() => rows(page)).toEqual(['✓65000:10:', '70000:9:', '65000:8:']);
  await sheet(page).getByRole('button', { name: 'Marcar serie 2 hecha' }).click(); await expect(sheet(page).getByRole('button', { name: /^Serie 2 hecha 70×9$/ })).toBeVisible(); await sheet(page).getByRole('button', { name: 'Más descanso' }).click(); await expect(field(page, 'Descanso')).toHaveValue('75'); await shot(page, info, '61-una-serie');
  await sheet(page).getByRole('button', { name: 'Todas', exact: true }).click(); await retype(field(page, 'Repeticiones'), '6'); await field(page, 'Repeticiones').press('Tab'); await expect.poll(() => rows(page)).toEqual(['✓65000:6:', '✓70000:6:', '65000:6:']);
  await sheet(page).getByRole('button', { name: 'Añadir una serie' }).click(); await expect(sheet(page).getByRole('button', { name: /^Serie 4/ })).toHaveAttribute('aria-pressed', 'true'); await sheet(page).getByRole('button', { name: /^Serie 1/ }).click(); await sheet(page).getByRole('button', { name: 'Quitar serie' }).click(); await expect.poll(() => rows(page)).toEqual(['✓70000:6:', '65000:6:', '65000:6:']);
  await page.getByRole('button', { name: 'Deshacer' }).click(); await expect.poll(() => rows(page)).toEqual(['✓65000:6:', '✓70000:6:', '65000:6:', '65000:6:']);
});

test('varios toques seguidos cuentan todos', async ({ page }) => {
  await page.goto('/'); await begin(page, [[BENCH, bench]]); await page.getByRole('button', { name: /^\+1/ }).evaluate((b: HTMLElement) => { b.click(); b.click(); }); await expect(card(page, 'Press de banca')).toContainText('2 de 3');
  await open(page, 'Press de banca'); await sheet(page).getByRole('button', { name: 'Más peso' }).evaluate((b: HTMLElement) => { for (let i = 0; i < 6; i++) b.click(); }); await expect.poll(() => rows(page)).toEqual(['✓75000:10:', '✓75000:10:', '75000:8:']);
});

test('T09-C4 · se puede escribir «57,5» o «57.5», y un texto sin sentido no borra lo que había', async ({ page }) => {
  await page.goto('/'); await begin(page, [[BENCH, '60000:10:;60000:10:']]); await open(page, 'Press de banca'); const weight = field(page, 'Peso'), type = async (t: string) => { await weight.fill(t); await weight.press('Enter'); };
  for (const t of ['57,5', '57.5']) { await type('50'); await expect.poll(() => rows(page)).toEqual(['50000:10:', '50000:10:']); await type(t); await expect.poll(() => rows(page)).toEqual(['57500:10:', '57500:10:']); await expect(weight).toHaveValue('57,5'); }
  for (const t of ['abc', '-3', '57,5,1', '99999', '']) { await type(t); await expect(weight).toHaveValue('57,5'); } expect(await rows(page)).toEqual(['57500:10:', '57500:10:']);
  await field(page, 'Descanso').fill('1:30'); await field(page, 'Descanso').press('Enter'); await expect(field(page, 'Descanso')).toHaveValue('90'); expect((await dump(page, 'item'))[0][0]['rest']).toBe(90);
});

test('T09-C5 · una plancha pide segundos, y una dominada no obliga a poner peso', async ({ page }, info) => {
  await page.goto('/'); await begin(page, [['c-plank', '::45;::45'], ['c-pullups', ':8:;:8:'], [BENCH, ':10:']]);
  await open(page, 'Plancha'); await expect(field(page, 'Tiempo')).toHaveValue('45'); await expect(field(page, 'Peso')).toHaveCount(0); await expect(field(page, 'Repeticiones')).toHaveCount(0); await sheet(page).getByRole('button', { name: 'Más tiempo' }).click(); await sheet(page).getByRole('button', { name: 'Marcar todas hechas' }).click(); await expect.poll(() => rows(page, 0)).toEqual(['✓::50', '✓::50']); await shot(page, info, '62-plancha'); await page.goBack(); await expect(sheet(page)).toHaveCount(0);
  await open(page, 'Dominadas'); await expect(field(page, 'Peso')).toHaveCount(0); await sheet(page).getByRole('button', { name: 'Marcar todas hechas' }).click(); await expect.poll(() => rows(page, 1)).toEqual(['✓:8:', '✓:8:']); await sheet(page).getByRole('button', { name: 'Añadir peso' }).click(); await field(page, 'Peso').fill('10'); await field(page, 'Peso').press('Enter'); await expect.poll(() => rows(page, 1)).toEqual(['✓10000:8:', '✓10000:8:']); await field(page, 'Peso').fill(''); await field(page, 'Peso').press('Enter'); await expect.poll(() => rows(page, 1)).toEqual(['✓:8:', '✓:8:']); await sheet(page).getByRole('button', { name: 'Cerrar' }).click();
  // Sin saber el peso, «+1» no apunta a ciegas: lo pide.
  await page.getByRole('button', { name: '+1 serie de Press de banca con barra' }).click(); await expect(sheet(page).getByRole('button', { name: 'Pon el peso y las repeticiones' })).toBeDisabled(); await field(page, 'Peso').fill('40'); await field(page, 'Peso').press('Enter'); await sheet(page).getByRole('button', { name: 'Marcar todas hechas' }).click(); await expect.poll(() => rows(page, 2)).toEqual(['✓40000:10:']);
});

test('T09-C6 · el histórico enseña las últimas sesiones de ese ejercicio, de la más nueva a la más antigua', async ({ page }, info) => {
  await page.goto('/'); const day = (d: number) => new Date(2026, 4, d, 19).getTime(); for (const [id, d, plan] of [['ses-old', 4, '55000:10:;55000:9:'], ['ses-new', 18, '60000:10:;60000:8:;62500:6:'], ['ses-mid', 11, '57500:10:']] as const) await begin(page, [[BENCH, plan, 9], ['c-plank', '::30', 1]], { id, start: day(d), end: day(d) + 3_600_000 });
  await begin(page, [[BENCH, '62500:8:', 1], ['c-pullups', ':8:']]); await open(page, 'Press de banca'); await expect(sheet(page)).toContainText('Última vez: 60 kg × 10, 8 · 62,5 kg × 6'); await sheet(page).getByRole('button', { name: 'Histórico' }).click();
  await expect(sheet(page).getByRole('list', { name: 'Últimas sesiones' }).getByRole('listitem')).toHaveText(['18 may60 kg × 10, 8 · 62,5 kg × 6', '11 may57,5 kg × 10', '4 may55 kg × 10, 9']); await shot(page, info, '63-historico');
  await sheet(page).getByRole('button', { name: 'Cerrar' }).click(); await open(page, 'Dominadas'); await expect(sheet(page)).toContainText('Es la primera vez que lo haces');
});

test('la ficha aguanta al recargar y con el texto al doble', async ({ page }, info) => {
  await page.goto('/'); await begin(page, DAY); await open(page, 'Press de banca'); await page.reload(); await expect(sheet(page)).toBeVisible(); await bigText(page); await fits(page); await uncut(page); await page.screenshot({ path: `test-results/shots/64-ficha-doble-${info.project.name}.png` }); await page.keyboard.press('Escape'); await expect(sheet(page)).toHaveCount(0); await expect(page).toHaveURL(/\/$/);
});

test('lo que se empieza a escribir nada más confirmar otra cifra no lo borra la pantalla al repintarse', async ({ page }) => {
  await page.goto('/'); await begin(page, [[BENCH, bench]]); await open(page, 'Press de banca'); const rest = field(page, 'Descanso'), saved = async () => (await dump(page, 'item'))[0][0]['rest'] ?? null; await retype(rest, '90'); await rest.press('Enter'); await expect.poll(saved).toBe(90);
  // Todo de un tirón, sin dejar que repinte entre medias: escribiendo desde fuera solo pasaría alguna vez.
  await rest.evaluate((i: HTMLInputElement) => { const write = (text: string) => { i.focus(); i.select(); if (text) document.execCommand('insertText', false, text); else document.execCommand('delete'); }; write(''); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); write('45'); });
  await expect.poll(saved).toBeNull(); await expect(rest).toHaveValue('45'); await rest.press('Enter'); await expect.poll(saved).toBe(45); await expect(rest).toHaveValue('45');
});
test('si un dato cambia por otro lado mientras se escribe, no se pierde lo escrito', async ({ page }) => {
  await page.goto('/'); await begin(page, [[BENCH, bench]]); await open(page, 'Press de banca'); const weight = field(page, 'Peso'), from = (kg: number) => run(page, [{ do: 'edit', id: 'ses1-i0', changes: { plan: bench.replaceAll('60000', String(kg * 1000)).replace(':8:', ':10:') } }]);
  // En Safari la cifra se queda seleccionada un instante después del toque.
  const touch = async (n: number) => { await retype(weight, ''); await expect.poll(() => weight.evaluate((i: HTMLInputElement) => i.selectionEnd! - i.selectionStart!)).toBe(n); };
  await from(60); await touch(2); await page.keyboard.type('7'); await from(90); await expect(card(page, 'Press de banca')).toContainText('90 kg'); await expect(weight).toHaveValue('7'); await page.keyboard.type('5'); await page.keyboard.press('Enter'); await expect.poll(() => rows(page)).toEqual(Array(3).fill('75000:10:')); await expect(weight).toHaveValue('75');
  // Si al final no se escribe nada que valga, queda lo que haya ahora y no lo de antes.
  await weight.blur(); await touch(2); await page.keyboard.type('x'); await from(80); await expect(card(page, 'Press de banca')).toContainText('80 kg'); await page.keyboard.press('Enter'); await expect(weight).toHaveValue('80'); await from(75); await expect(weight).toHaveValue('75');
});
