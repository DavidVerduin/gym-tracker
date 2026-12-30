import { expect, Page } from '@playwright/test';
import { run, serveShared } from './account';

/** [ejercicio, series previstas (o vueltas, si es cardio), cuántas están hechas] */
export type Row = [string, string, number?];
const same = (n: number, set: string) => Array(n).fill(set).join(';');
export const DAY: Row[] = [['c-barbell-squat', same(4, '80000:8:'), 4], ['c-barbell-bench-press-medium-grip', same(4, '60000:10:'), 2], ['c-wide-grip-lat-pulldown', same(4, '50000:12:')], ['c-standing-military-press', same(3, '35000:10:')], ['c-seated-cable-rows', same(3, '45000:12:')], ['c-dumbbell-bicep-curl', same(3, '12000:12:')], ['c-pullups', same(3, ':8:')], ['c-plank', same(3, '::45')]];
/** Una sesión en marcha, guardada como si se hubiera empezado en este dispositivo. Los ejercicios son i0, i1… */
export async function begin(page: Page, rows: Row[], o: { id?: string; name?: string; start?: number; end?: number } = {}) {
  await serveShared(page); const id = o.id ?? 'ses1', start = o.start ?? await page.evaluate(() => Date.now()) - 24.5 * 60_000; // con medio minuto de margen: el panel redondea hacia abajo y se refresca cada 10 s
  await run(page, [{ do: 'create', entity: 'session', id, fields: { name: o.name ?? 'Empuje', start, ...(o.end ? { end: o.end } : {}) } }, ...rows.flatMap(([exercise, plan, done = 0], i) => [
    { do: 'create' as const, entity: 'item', id: `${id}-i${i}`, fields: { session: id, exercise, order: i, plan } },
    ...plan.split(';').slice(0, done).map((s, slot) => { const [weight, reps, secs] = s.split(':').map((n) => (n ? Number(n) : null)); return { do: 'create' as const, entity: 'set', id: `${id}-i${i}-s${slot}`, fields: { item: `${id}-i${i}`, slot, at: start + slot * 1000, ...(s.includes(':') ? { weight, reps, secs } : { legs: s }) } }; }),
  ])]);
  if (!o.end) await expect(page.getByRole('list', { name: 'Ejercicios de la sesión' })).toBeVisible();
}
/** Todo lo guardado en este navegador, para comparar antes y después. */
export const dump = (page: Page, ...entities: string[]) => page.evaluate(async (l) => {
  const { openEngine } = await import('/shared/client/engine.js' as string), e = await openEngine({ name: 'gym' }), out = l.map((x) => e.all(x).sort((a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : 1))); e.close(); return out as Record<string, any>[][];
}, entities);
export const card = (page: Page, name: string) => page.locator('session-card').filter({ hasText: name });
/** «Listo» al preparar una sesión, diga lo que diga el aviso de los músculos que faltan. */
export async function accept(page: Page) { await page.getByRole('button', { name: 'Listo' }).click(); const go = page.getByRole('button', { name: 'Seguir así' }); if (await go.isVisible()) await go.click(); }
