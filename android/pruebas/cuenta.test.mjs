import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { airplane, online, open, photo, reset, sleep } from './movil.mjs';
import { createServer } from './servidor.mjs';

const server = createServer(4730);
before(() => server.start());
after(async () => { airplane(false); await server.end(); });

test('la APK entra en un servidor de casa sin cifrar, sincroniza y aguanta sin él', async () => {
  reset(); let app = await open(); await app.see('Solo en este dispositivo'); await app.tap('Solo en este dispositivo'); await app.see('Dirección de tu servidor');
  await server.enter(app, 'no-es-esta'); await app.see('Usuario o contraseña incorrectos'); await server.enter(app); await app.see('Todo está subido'); await app.see('Este dispositivo'); photo('20-cuenta');
  await server.halt(); await app.tap('Sincronizar ahora'); await app.see('No se llega al servidor'); await server.start(); await app.tap('Sincronizar ahora'); await app.see('Todo está subido');
  airplane(true); await app.see('No se llega al servidor'); airplane(false); await online(); await app.see('Todo está subido'); // sin tocar nada: al volver la red
  app.close(); app = await open(); await app.see('Todo está subido');
  // Se cambia la contraseña desde el servidor: este móvil deja de tener acceso.
  const fresh = server.renew(); await app.tap('Sincronizar ahora'); await app.see('Vuelve a entrar');
  await server.enter(app, fresh); await app.see('Todo está subido'); await app.eval('history.back()'); await sleep(300); assert.match(await app.text(), /Al día/); app.close();
});
