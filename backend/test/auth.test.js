import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ensureAccount, setAccount } from '../src/auth.js';
import { loadConfig } from '../src/config.js';
import { openDb } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';
import { PASSWORD, start } from './helpers.js';

test('la web entra con una cookie que no se puede leer; la APK, con su llave', async (t) => {
  const s = await start(t), web = s.client(), app = s.client(); assert.deepEqual((await web.get('/api/auth/session')).body, { user: null });
  assert.equal((await web.login('oga')).body.key, undefined); assert.match(web.setCookie, /HttpOnly; SameSite=Strict; Max-Age=15552000$/); assert.equal((await web.get('/api/auth/session')).body.user.username, 'oga');
  assert.match((await app.login(' OGA ', { app: true })).body.key, /^[\w-]{43}$/); assert.equal(app.setCookie, ''); assert.equal((await app.get('/api/auth/session')).body.user.username, 'oga');
  // Una no vale como la otra: robar la cookie no da una llave, ni al revés.
  const token = web.cookie.split('=')[1]; assert.equal((await s.client().get('/api/auth/devices', undefined, { authorization: `Bearer ${token}` })).status, 401); assert.equal((await s.client().get('/api/auth/devices', undefined, { cookie: `gym_session=${app.key}` })).status, 401); assert.equal((await s.client().get('/api/auth/devices', undefined, { authorization: 'Bearer corta' })).status, 401);
  assert.ok(!JSON.stringify(s.db.all('SELECT * FROM keys')).includes(token), 'solo se guarda la huella');
  await web.post('/api/auth/logout'); assert.match(web.setCookie, /Max-Age=0/); await app.post('/api/auth/logout'); assert.equal((await app.get('/api/auth/devices')).status, 401); assert.equal(s.db.get('SELECT COUNT(*) n FROM keys').n, 0);
  assert.equal((await web.post('/api/auth/login', { username: 'oga', password: PASSWORD, app: 'sí' })).status, 400); assert.equal((await web.post('/api/auth/register', { username: 'otro', password: PASSWORD })).status, 401, 'no hay registro');
});
test('T05-C4 · solo aceptan cambios la web propia y la APK', async (t) => {
  const s = await start(t), c = await s.enter(), host = new URL(s.base).host, go = (origin) => c.post('/api/auth/logout', {}, origin ? { origin } : {});
  for (const bad of ['https://otra.web', 'null', `https://${host}.otra.web`, 'http://localhost', 'https://localhost:4600', 'no es una dirección']) assert.equal((await go(bad)).status, 403, bad);
  assert.equal((await c.get('/api/auth/session')).body.user.username, 'oga', 'los intentos ajenos no han cerrado la sesión'); assert.equal((await c.get('/api/auth/session', undefined, { origin: 'https://otra.web' })).headers.get('access-control-allow-origin'), null);
  for (const good of ['', `http://${host}`, 'https://localhost']) assert.equal((await go(good)).status, 200, good || 'sin origen');
});
test('T05-C4 · límite de intentos de contraseña, que no se salta declarando otra dirección', async (t) => {
  const s = await start(t, { LOGIN_MAX_ATTEMPTS: '3' }), c = s.client(), go = (password, i, username = 'oga') => c.post('/api/auth/login', { username, password }, { 'x-forwarded-for': `203.0.113.${i}` });
  for (let i = 0; i < 3; i++) assert.equal((await go('mala', i)).status, 401); const r = await go(PASSWORD, 9); assert.equal(r.status, 429); assert.match(r.body.error, /Prueba dentro de 15 min/); assert.equal((await go('mala', 9, 'nadie')).status, 429);
});
test('T05-C4 · a la vez tampoco se salta, y acertar limpia la cuenta de fallos', async (t) => {
  const s = await start(t, { LOGIN_MAX_ATTEMPTS: '3' }), c = s.client(), many = await Promise.all(Array.from({ length: 12 }, () => c.post('/api/auth/login', { username: 'oga', password: 'mala' }))); assert.equal(many.filter((r) => r.status === 401).length, 3);
  const z = await start(t, { LOGIN_MAX_ATTEMPTS: '3' }), d = z.client(); for (let i = 0; i < 5; i++) { assert.equal((await d.login('oga', { password: 'mala' })).status, 401); assert.equal((await d.login()).status, 200); }
});
test('detrás de un proxy de confianza: cookie segura y límite por la dirección de verdad', async (t) => {
  const s = await start(t, { TRUST_PROXY: '127.0.0.1', LOGIN_MAX_ATTEMPTS: '1' }), c = s.client(), go = (password, ip) => c.post('/api/auth/login', { username: 'oga', password }, { 'x-forwarded-for': ip, 'x-forwarded-proto': 'https' });
  assert.equal((await go('mala', '203.0.113.1')).status, 401); assert.equal((await go(PASSWORD, '203.0.113.1')).status, 429); assert.equal((await go(PASSWORD, '203.0.113.2')).status, 200); assert.match(c.setCookie, /; Secure$/);
});
test('el acceso se alarga con el uso y caduca sin él', async (t) => {
  let clock = Date.now(); const s = await start(t, { SESSION_DAYS: '10' }, { now: () => clock }), web = await s.enter(), app = await s.enter('oga', { app: true }), day = 864e5;
  clock += 4 * day; await web.get('/api/auth/session'); assert.equal(web.setCookie, ''); clock += 2 * day; await web.get('/api/auth/session'); assert.match(web.setCookie, /Max-Age=864000/); clock += 6 * day; assert.equal((await web.get('/api/auth/devices')).body.devices.length, 1, 'la que no se ha usado ya no cuenta'); assert.equal((await app.get('/api/auth/devices')).status, 401);
  clock += 11 * day; assert.equal((await web.get('/api/auth/session')).body.user, null); await s.enter(); assert.equal(s.db.get('SELECT COUNT(*) n FROM keys').n, 1, 'las caducadas se borran');
});
test('cambiar la contraseña echa a los demás dispositivos y pide la actual', async (t) => {
  const s = await start(t), a = await s.enter(), b = await s.enter('oga', { app: true }), go = (current, password) => a.patch('/api/auth/password', { current, password }); fs.writeFileSync(path.join(s.dir, 'clave-inicial'), 'x');
  assert.equal((await go('mala', 'nueva-clave-1')).status, 403); assert.equal((await go(PASSWORD, 'corta')).status, 400); assert.equal((await go(PASSWORD, 'x'.repeat(201))).status, 400); assert.equal((await go(PASSWORD, 'nueva-clave-1')).status, 200);
  assert.equal((await a.get('/api/auth/devices')).status, 200); assert.equal((await b.get('/api/auth/devices')).status, 401); assert.equal((await s.client().login()).status, 401); assert.equal((await s.client().login('oga', { password: 'nueva-clave-1' })).status, 200); assert.ok(!fs.existsSync(path.join(s.dir, 'clave-inicial')), 'la inicial ya no sirve: se borra');
});
test('la cuenta se crea una vez, con contraseña generada si no se da, y desde el servidor se puede cambiar', async (t) => {
  const s = await start(t), config = loadConfig({ DATA_DIR: path.join(s.dir, 'nueva') }), db = openDb(path.join(config.dataDir, 'gym.db')), file = path.join(config.dataDir, 'clave-inicial'), log = console.log; console.log = () => {};
  try { await ensureAccount(db, config); await ensureAccount(db, config); } finally { console.log = log; } assert.equal(db.get('SELECT COUNT(*) n FROM users').n, 1); assert.equal(db.get('SELECT username FROM users').username, 'gym'); assert.match(fs.readFileSync(file, 'utf8'), /^[\w-]{12}\n$/); assert.equal(fs.statSync(file).mode & 0o777, 0o600); db.close();
  await assert.rejects(setAccount(s.db, 'con espacios', PASSWORD), /Usuario/); const c = await s.enter();
  const run = (user) => execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/account.js', user], { env: { ...process.env, DATA_DIR: s.dir }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); const out = run('oga'); assert.match(out, /Contraseña cambiada/); assert.equal((await c.get('/api/auth/devices')).status, 401); assert.equal((await c.login('oga', { password: /Contraseña: (.*)/.exec(out)[1] })).status, 200); assert.match(run('ana'), /Cuenta creada/); assert.throws(() => run('x'));
});
test('una avalancha de contraseñas no deja sin memoria al servidor', async () => { const r = await Promise.allSettled(Array.from({ length: 40 }, (_, i) => hashPassword(`clave-${i}`))); assert.ok(r.some((x) => x.status === 'rejected' && x.reason.status === 429)); assert.ok(r.filter((x) => x.status === 'fulfilled').length >= 30); });
