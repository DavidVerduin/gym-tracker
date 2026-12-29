import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { airplane, online, open, photo, reset, sleep, until } from './movil.mjs';

// El servidor de verdad, en este equipo. Desde el móvil emulado se llega a él por 10.0.2.2.
const PORT = 4730, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-')), env = { ...process.env, PORT: String(PORT), DATA_DIR: dir, ACCOUNT_USER: 'oga', STATIC_DIR: '/nada' }, node = ['--disable-warning=ExperimentalWarning'];
let server;
const start = async () => { server = spawn('node', [...node, 'backend/src/server.js'], { env, stdio: 'ignore' }); await until('el servidor responde', async () => (await fetch(`http://127.0.0.1:${PORT}/api/health`)).ok); };
const halt = async () => { server.kill(); await new Promise((r) => { server.once('exit', r); }); };
const type = (app, label, text) => app.eval(`(() => { const i = [...document.querySelectorAll('label')].find((l) => l.innerText.trim() === ${JSON.stringify(label)}).querySelector('input'); i.value = ${JSON.stringify(text)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
const enter = async (app, password) => { await type(app, 'Dirección de tu servidor', `10.0.2.2:${PORT}`); await type(app, 'Usuario', 'oga'); await type(app, 'Contraseña', password); await app.tap('Entrar'); };

before(start);
after(async () => { airplane(false); await halt(); fs.rmSync(dir, { recursive: true, force: true }); });

test('la APK entra en un servidor de casa sin cifrar, sincroniza y aguanta sin él', async () => {
  const password = fs.readFileSync(path.join(dir, 'clave-inicial'), 'utf8').trim();
  reset(); let app = await open(); await app.see('Solo en este dispositivo'); await app.tap('Solo en este dispositivo'); await app.see('Dirección de tu servidor');
  await enter(app, 'no-es-esta'); await app.see('Usuario o contraseña incorrectos'); await enter(app, password); await app.see('Todo está subido'); await app.see('Este dispositivo'); photo('20-cuenta');
  await halt(); await app.tap('Sincronizar ahora'); await app.see('No se llega al servidor'); await start(); await app.tap('Sincronizar ahora'); await app.see('Todo está subido');
  airplane(true); await app.see('No se llega al servidor'); airplane(false); await online(); await app.see('Todo está subido'); // sin tocar nada: al volver la red
  app.close(); app = await open(); await app.see('Todo está subido');
  // Se cambia la contraseña desde el servidor: este móvil deja de tener acceso.
  const fresh = /Contraseña: (.+)/.exec(execFileSync('node', [...node, 'backend/src/account.js', 'oga'], { env, encoding: 'utf8' }))[1]; await app.tap('Sincronizar ahora'); await app.see('Vuelve a entrar');
  await enter(app, fresh); await app.see('Todo está subido'); await app.eval('history.back()'); await sleep(300); assert.match(await app.text(), /Al día/); app.close();
});
