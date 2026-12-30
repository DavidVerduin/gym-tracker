import { expect, test } from '@playwright/test';
import { bigText, errorsOf, fits, shot } from './helpers';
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
