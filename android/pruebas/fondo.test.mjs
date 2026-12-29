import { after, test } from 'node:test';
import { themeOf } from '../../shared/src/themes.js';
import { airplane, alike, open, photo, pixels, reset, until } from './movil.mjs';

after(() => airplane(false));

test('T19-C3 · recién instalada y sin conexión, la aplicación ya abre con su fondo', async () => {
  reset(); airplane(true); const app = await open();
  for (const id of ['noche', 'menta']) {
    const t = themeOf(id, true); await app.tap('Ajustes'); await app.tap(t.name); await until(`se elige ${t.name}`, async () => (await app.eval('document.documentElement.dataset.theme')) === id); await app.tap('Progreso'); await app.see('Todavía no hay nada');
    // Pegado al borde izquierdo: la mancha hacia un tercio de la altura, y más abajo el color liso del tema.
    await until(`se ve la mancha de ${t.name}`, () => { const [flat, ...edge] = pixels([6, 0.6], ...[0.28, 0.3, 0.32, 0.34, 0.36, 0.38].map((y) => [6, y])); return (edge.some((c) => alike(c, t.art[1], 10)) && alike(flat, t.vars.bg, 10)) || Promise.reject(new Error(`${edge} · ${flat} y no ${t.art[1]} · ${t.vars.bg}`)); }); photo(`50-fondo-${id}`);
  }
  app.close();
});
