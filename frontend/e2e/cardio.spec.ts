import { expect, test } from '@playwright/test';
import { enter, run, serveShared, session, sessions } from './account';
import { shot } from './helpers';

test('T28-C7 · si la app es más nueva que el servidor espera sin perder nada, y si es más antigua pide actualizarse', async ({ page, browser }, info) => {
  await serveShared(page); const who = await enter(page), badge = page.locator('sync-badge'); let shift = 1;
  // El servidor es el de verdad: lo que cambia es la versión que dice tener la app.
  await page.route('**/api/sync', async (r) => { const body = r.request().postDataJSON(); await r.continue({ postData: JSON.stringify({ ...body, protocol: body.protocol + shift }) }); });
  await run(page, [session('Sin subir')]); await page.goto('/'); await expect(badge).toHaveText('El servidor está por actualizar · 1 por subir'); await shot(page, info, '150-servidor-antiguo');
  await badge.getByRole('button').click(); await expect(page.getByText('Falta 1 cambio por subir. El servidor tiene una versión anterior a la de esta app.')).toBeVisible(); await expect(page.getByRole('heading', { name: 'Cambios que el servidor no ha aceptado' })).toHaveCount(0);
  shift = -1; await page.goto('/'); await expect(badge).toHaveText('Actualiza la app · 1 por subir'); expect(await sessions(page)).toEqual(['Sin subir']);
  // En cuanto se entienden, sube lo que estaba esperando y llega al otro dispositivo.
  shift = 0; await page.goto('/cuenta'); await expect(page.getByText('Todo está subido')).toBeVisible(); const other = await (await browser.newContext()).newPage(); await serveShared(other); await enter(other, who); expect(await sessions(other)).toEqual(['Sin subir']); await other.context().close();
});
