import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { adb, installed, open, photo, reset, sh, until, upgrade } from './movil.mjs';
import { createServer } from './servidor.mjs';

const server = createServer(4732, { APK_CODE: '2' });
before(() => server.start()); after(() => server.end());

test('T12-C3 · la APK encuentra la versión nueva en su servidor, abre la descarga y, ya actualizada, deja de avisar', async () => {
  reset(1); let app = await open(); assert.equal(installed(), 1); await app.tap('Ajustes'); await app.tap('Cuenta'); await server.enter(app); await app.see('Hay una versión nueva'); await app.see('Es la 1.0.2');
  await app.tap('Volver'); await app.tap('Sesión'); await app.tap('Empezar una sesión vacía'); await app.see('Añade el primer ejercicio'); assert.ok(!(await app.text()).includes('Hay una versión nueva'), 'con una sesión en marcha no avisa'); await app.tap('Terminar sesión'); await app.see('Es la 1.0.2'); photo('40-version');
  adb('logcat', '-c'); await app.tap('Descargar'); await until('se pide abrir la descarga', () => /act=android\.intent\.action\.VIEW.*dat=https:\/\/github\.com/.test(sh('logcat -d -s ActivityTaskManager:I Capacitor:* | grep -i github || true')) || /github\.com/.test(sh('logcat -d | grep -iE "action.VIEW|ActivityNotFound" || true'))); app.close();
  upgrade(2); app = await open(); assert.equal(installed(), 2); await app.see('¿Qué toca hoy?'); assert.ok(!(await app.text()).includes('Hay una versión nueva')); await app.tap('Ajustes'); await app.see('Versión 1.0.2'); await app.tap('Cuenta'); await app.see('Todo está subido'); app.close();
});
