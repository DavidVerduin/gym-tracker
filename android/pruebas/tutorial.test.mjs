import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { APP, open, reset, sh, sleep, stop, until } from './movil.mjs';

after(() => stop());
const shown = (app) => app.eval(`document.querySelector('ui-tour dialog[open] h2')?.innerText ?? ''`), over = (app) => app.eval(`document.querySelector('ui-tour')?.dataset.over ?? ''`);

test('T39-C2 · recién instalada sale el tutorial, «Atrás» lo quita sin salir de la aplicación, y no vuelve', async () => {
  reset(); let app = await open({ tours: true }); await until('sale el tutorial', async () => (await shown(app)) === 'El cronómetro');
  await app.tap('Siguiente'); await until('pasa al siguiente', async () => (await shown(app)) !== 'El cronómetro');
  sh('input keyevent KEYCODE_BACK'); await until('«Atrás» lo quita', async () => (await shown(app)) === ''); await sleep(500); assert.ok(sh('dumpsys activity activities').split('\n').some((l) => /ResumedActivity/.test(l) && l.includes(APP)), 'sigue abierta');
  await app.tap('Iniciar'); await app.see('Pausa');
  // Cerrada del todo y abierta otra vez, no sale; en otra pantalla, el suyo sí.
  app.close(); stop(); app = await open({ tours: true }); await until('ya había salido', async () => (await over(app)) === 'inicio'); assert.equal(await shown(app), '');
  await app.tap('Progreso'); await until('sale el de Progreso', async () => (await shown(app)) !== ''); await app.tap('Saltar todos'); await app.tap('Ajustes'); await until('no salen más', async () => (await over(app)) === 'ajustes'); app.close();
});
