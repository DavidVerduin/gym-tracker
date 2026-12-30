import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { CONFIRM_MS } from '../src/admin.js';
import { openDb } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';
import { device, PASSWORD, start } from './helpers.js';

const NEW = 'nublado cuchara tren', DAY = 864e5;
const accounts = async (c) => (await c.get('/api/admin/accounts')).body.accounts, named = async (c, u) => (await accounts(c)).find((x) => x.username === u);
const invite = async (c, body = {}) => (await c.post('/api/admin/invites', body)).body;
const register = (s, code, username, password = NEW) => { const c = s.client(); return c.post('/api/auth/register', { code, username, password }).then((r) => { if (r.status === 200) c.user = r.body.user; return { ...r, c }; }); };
const clocked = async (t, env) => { const at = { t: Date.now() }, s = await start(t, env, { now: () => at.t, log: { error() {} } }); return { ...s, at }; };

test('T24-C1 · registrarse exige una invitación, que caduca y vale una sola vez', async (t) => {
  const s = await clocked(t), oga = await s.enter(), { code } = await invite(oga, { note: ' Ana ' }); assert.match(code, /^[0-9A-HJKMNP-TV-Z]{12}$/);
  for (const bad of [undefined, '', 'ABCD-EFGH-JKMN', { a: 1 }]) assert.equal((await register(s, bad, 'ana')).body.code, 'invite');
  // Lo que se hace mal no la gasta: ni el nombre, ni la contraseña.
  assert.match((await register(s, code, 'mamá')).body.error, /sin acento/); assert.equal((await register(s, code, 'oga')).status, 409); assert.match((await register(s, code, 'ana', 'ana1234567')).body.error, /adivinar/); assert.match((await register(s, code, 'ana', 'corta')).body.error, /al menos 10/);
  const seen = (await s.client().post('/api/auth/invite', { code })).body; assert.deepEqual([seen.kind, seen.expiresAt], ['account', s.at.t + 7 * DAY]);
  const ana = await register(s, code.toLowerCase().replace(/(....)/g, '$1-'), ' Ana '); assert.equal(ana.status, 200); assert.deepEqual([ana.body.user.username, ana.body.user.admin], ['ana', false]); assert.equal((await ana.c.get('/api/auth/devices')).body.devices.length, 1, 'ya está dentro');
  assert.equal((await register(s, code, 'eva')).status, 404, 'gastada'); assert.equal((await s.client().login('ana', { password: NEW })).status, 200);
  const short = await invite(oga, { days: 1 }); s.at.t += DAY; assert.equal((await register(s, short.code, 'eva')).status, 404, 'caducada'); assert.ok(!JSON.stringify(s.db.all('SELECT * FROM invites')).includes(short.code), 'solo se guarda la huella');
});
test('T24-C1 · dos registros a la vez con la misma invitación, o con el mismo nombre: solo entra uno', async (t) => {
  const s = await start(t), oga = await s.enter(), one = await invite(oga), both = await Promise.all(['ana', 'eva', 'luz'].map((u) => register(s, one.code, u))); assert.deepEqual(both.map((r) => r.status).sort(), [200, 404, 404]);
  const [a, b] = [await invite(oga), await invite(oga)], same = await Promise.all([a, b].map((i) => register(s, i.code, 'pepe'))); assert.deepEqual(same.map((r) => r.status).sort(), [200, 409]); assert.equal(s.db.get('SELECT COUNT(*) n FROM users').n, 3);
  const left = same[0].status === 409 ? a : b; assert.equal((await register(s, left.code, 'paco')).status, 200, 'la del que ha fallado sigue valiendo');
});

test('T24-C2 · al actualizar, la primera cuenta administra y nadie tiene que volver a entrar', async (t) => {
  const s = await start(t), dir = path.join(s.dir, 'antes'), steps = path.join(dir, 'pasos'), file = path.join(dir, 'gym.db'), all = new URL('../migrations/', import.meta.url); fs.mkdirSync(steps, { recursive: true });
  for (const f of ['001_inicio.sql', '002_fotos.sql']) fs.copyFileSync(new URL(f, all), path.join(steps, f));
  const old = openDb(file, { migrations: steps }), sha = crypto.createHash('sha256').update('a'.repeat(43)).digest('hex'), far = Date.now() + 90 * DAY;
  for (const [id, at] of [['segunda', 200], ['primera', 100]]) old.run('INSERT INTO users VALUES (?,?,?,?)', id, id, '-', at); old.run("INSERT INTO keys VALUES ('k',?,'primera','app','Móvil',1,1,?)", sha, far); old.run("INSERT INTO records VALUES ('primera','r','session','{}')"); old.close();
  const db = openDb(file); assert.deepEqual(db.all('SELECT id, admin, blocked_at b FROM users ORDER BY id').map((u) => [u.id, u.admin, u.b]), [['primera', 1, null], ['segunda', 0, null]]);
  assert.deepEqual({ ...db.get('SELECT token_hash t, expires_at e, confirmed_at c FROM keys') }, { t: sha, e: far, c: 0 }); assert.equal(db.get('SELECT COUNT(*) n FROM records').n, 1); db.close(); assert.equal(fs.readdirSync(path.join(dir, 'backups')).length, 1);
  assert.equal((await named(await s.enter(), 'oga')).admin, true, 'en un servidor nuevo también');
});

const ROUTES = [['get', '/accounts'], ['patch', '/accounts/ID', { admin: true }], ['post', '/accounts/ID/delete', { username: 'ana' }], ['post', '/accounts/ID/password'], ['get', '/invites'], ['post', '/invites', {}], ['delete', '/invites/INV']];
test('T24-C3 · solo administra quien puede, y con la contraseña puesta hace poco', async (t) => {
  const s = await clocked(t), oga = await s.enter(), ana = await s.enter('ana'), { id } = await invite(oga), before = () => JSON.stringify([s.db.all('SELECT id, username, admin, blocked_at FROM users'), s.db.all('SELECT * FROM invites')]), was = before();
  const every = async (c, status, code) => { for (const [m, p, body] of ROUTES) { const r = await c[m](`/api/admin${p.replace('ID', ana.user.id).replace('INV', id)}`, body); assert.equal(r.status, status, `${m} ${p}`); assert.equal(r.body.code, code, `${m} ${p}`); } };
  await every(s.client(), 401, undefined); await every(ana, 403, 'admin'); s.at.t += CONFIRM_MS + 1; await every(oga, 403, 'confirm'); assert.equal(before(), was, 'no ha cambiado nada');
  assert.equal((await oga.post('/api/auth/confirm', { password: 'no es esta' })).body.code, 'password'); assert.equal((await oga.get('/api/admin/accounts')).status, 403); assert.equal((await oga.post('/api/auth/confirm', { password: PASSWORD })).status, 200); assert.equal((await accounts(oga)).length, 2);
  // Confirmar en un dispositivo no vale para los demás, y quitar la administración se nota al momento.
  const other = await s.enter(); s.at.t += CONFIRM_MS; await oga.post('/api/auth/confirm', { password: PASSWORD }); s.at.t += 1; assert.equal((await other.get('/api/admin/accounts')).status, 403);
  await oga.patch(`/api/admin/accounts/${ana.user.id}`, { admin: true }); await ana.post('/api/auth/confirm', { password: PASSWORD }); assert.equal((await accounts(ana)).length, 2); await oga.patch(`/api/admin/accounts/${ana.user.id}`, { admin: false }); assert.equal((await ana.get('/api/admin/accounts')).status, 403);
});
test('T24-C3 · quien administra ve quién hay, nunca su contraseña ni lo que entrena', async (t) => {
  const s = await start(t), oga = await s.enter(), ana = await s.enter('ana', { app: true, label: 'Móvil de Ana' }), d = await device(ana); await d.add({ name: 'Secreto' }); await d.sync();
  const l = await accounts(oga); assert.deepEqual(l.map((x) => Object.keys(x).sort().join()), Array(2).fill('admin,blocked,createdAt,devices,id,lastSeen,username,you')); assert.deepEqual(l.map((x) => [x.username, x.you, x.devices]), [['ana', false, 1], ['oga', true, 1]]); assert.doesNotMatch(JSON.stringify(l), /scrypt|Secreto|Móvil/);
});

test('T24-C4 · siempre queda alguien que administre', async (t) => {
  const s = await start(t), oga = await s.enter(), ana = await s.enter('ana'), edit = (c, u, b) => c.patch(`/api/admin/accounts/${u.user.id}`, b);
  assert.match((await edit(oga, oga, { admin: false })).body.error, /alguien que administre/); assert.equal((await edit(oga, oga, { blocked: true })).status, 409); assert.equal((await oga.post(`/api/admin/accounts/${oga.user.id}/delete`, { username: 'oga' })).status, 409); assert.equal((await named(oga, 'oga')).admin, true);
  // Dos que se quitan a la vez el uno al otro.
  await edit(oga, ana, { admin: true }); const r = await Promise.all([edit(oga, ana, { blocked: true }), edit(ana, oga, { blocked: true })]); assert.equal(r.filter((x) => x.status === 200).length, 1); assert.equal(s.db.get('SELECT COUNT(*) n FROM users WHERE admin=1 AND blocked_at IS NULL').n, 1);
});
test('T24-C4 · con otra persona al mando se puede dejar de administrar, y sus invitaciones dejan de valer', async (t) => {
  const s = await start(t), oga = await s.enter(), ana = await s.enter('ana'), { code } = await invite(oga); await oga.patch(`/api/admin/accounts/${ana.user.id}`, { admin: true });
  assert.equal((await oga.patch(`/api/admin/accounts/${oga.user.id}`, { admin: false })).status, 200); assert.equal((await oga.get('/api/admin/accounts')).status, 403); assert.equal((await register(s, code, 'eva')).status, 404);
});

test('T24-C5 · bloquear corta el acceso al momento, y al desbloquear no se ha perdido nada', async (t) => {
  const s = await start(t), oga = await s.enter(), ana = await s.enter('ana'), app = await s.enter('ana', { app: true }), d = await device(app), edit = (b) => oga.patch(`/api/admin/accounts/${ana.user.id}`, b); await d.add(); await d.sync();
  const reset = (await oga.post(`/api/admin/accounts/${ana.user.id}/password`)).body; assert.equal((await edit({ blocked: true })).status, 200); await d.add({ name: 'Sin subir' });
  for (const c of [ana, app]) assert.equal((await c.get('/api/auth/devices')).status, 401); await assert.rejects(d.sync(), { status: 401 }); assert.equal(d.engine.pending, 1);
  assert.match((await s.client().login('ana')).body.error, /bloqueada/); assert.equal((await s.client().login('ana', { password: 'no es esta' })).status, 401, 'sin la contraseña no se dice que está bloqueada'); assert.equal((await s.client().post('/api/auth/reset', { code: reset.code, password: NEW })).status, 404); assert.equal((await oga.post(`/api/admin/accounts/${ana.user.id}/password`)).status, 409);
  await edit({ blocked: false }); assert.equal((await ana.get('/api/auth/devices')).status, 401, 'los accesos de antes no vuelven'); await app.login('ana', { app: true }); await d.sync(); assert.equal(d.engine.pending, 0); assert.equal(s.db.get('SELECT COUNT(*) n FROM records WHERE user_id=?', ana.user.id).n, 2);
});
test('T24-C5 · borrar una cuenta elimina todo lo suyo y nada de las demás', async (t) => {
  const s = await start(t), oga = await s.enter(), ana = await s.enter('ana'), jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString('base64'), tables = ['keys', 'ops', 'records', 'photos'], count = (u) => tables.map((x) => s.db.get(`SELECT COUNT(*) n FROM ${x} WHERE user_id=?`, u.user.id).n);
  for (const c of [oga, ana]) { const d = await device(c); await d.add(); await d.sync(); await c.req('PUT', '/api/photos/foto-1', { data: jpeg }); } assert.deepEqual(count(ana), [1, 1, 1, 1]);
  const go = (username) => oga.post(`/api/admin/accounts/${ana.user.id}/delete`, { username }); for (const bad of ['', undefined, 'oga']) assert.equal((await go(bad)).status, 400); assert.equal((await go('Ana ')).status, 200); assert.deepEqual(count(ana), [0, 0, 0, 0]); assert.deepEqual(count(oga), [1, 1, 1, 1]);
  assert.equal((await ana.get('/api/auth/devices')).status, 401); assert.equal((await s.client().login('ana')).status, 401); assert.equal((await go('ana')).status, 404); assert.equal(s.db.get('PRAGMA foreign_key_check'), undefined);
});
test('cambiar el nombre: se entra con el nuevo, sin salir de donde estaba', async (t) => {
  const s = await start(t), oga = await s.enter(), ana = await s.enter('ana'), edit = (b) => oga.patch(`/api/admin/accounts/${ana.user.id}`, b); assert.equal((await edit({ username: 'oga' })).status, 409); for (const bad of [{ username: 'á' }, { username: 5 }, { admin: 'sí' }, {}]) assert.equal((await edit(bad)).status, 400); assert.equal((await edit({ username: ' Anita ' })).status, 200);
  assert.equal((await ana.get('/api/auth/session')).body.user.username, 'anita'); assert.equal((await s.client().login('anita')).status, 200); assert.equal((await s.client().login('ana')).status, 401);
});

test('T24-C6 · las contraseñas guardadas como antes siguen valiendo y se refuerzan al entrar', async (t) => {
  const s = await start(t), salt = crypto.randomBytes(16), old = `scrypt$${salt.toString('base64')}$${crypto.scryptSync('de-antes', salt, 32, { N: 32768, r: 8, p: 1, maxmem: 2 ** 26 }).toString('base64')}`, now = () => s.db.get("SELECT password_hash h FROM users WHERE username='oga'").h; s.db.run("UPDATE users SET password_hash=? WHERE username='oga'", old);
  assert.equal((await s.client().login('oga', { password: 'otra' })).status, 401); assert.equal(now(), old); assert.equal((await s.client().login('oga', { password: 'de-antes' })).status, 200); assert.match(now(), /^scrypt3\$/); const strong = now(); assert.equal((await s.client().login('oga', { password: 'de-antes' })).status, 200); assert.equal(now(), strong);
  // Un acento escrito de dos maneras es el mismo.
  s.db.run("UPDATE users SET password_hash=? WHERE username='oga'", await hashPassword('ca\u00f1o\u0301n')); assert.equal((await s.client().login('oga', { password: 'can\u0303\u00f3n' })).status, 200);
});
test('T24-C7 · una contraseña olvidada se cambia con un enlace de un solo uso, y cierra los demás dispositivos', async (t) => {
  const s = await clocked(t), oga = await s.enter(), ana = await s.enter('ana'), ask = async () => (await oga.post(`/api/admin/accounts/${ana.user.id}/password`)).body, c = s.client(), go = (code, password = NEW) => c.post('/api/auth/reset', { code, password }); const first = await ask(), { code } = await ask();
  assert.equal((await go(first.code)).status, 404, 'solo vale el último'); assert.equal((await register(s, code, 'eva')).status, 404, 'no sirve para otra cosa'); assert.equal((await go((await invite(oga)).code)).status, 404, 'ni al revés'); assert.deepEqual((await c.post('/api/auth/invite', { code })).body, { kind: 'password', username: 'ana', expiresAt: s.at.t + DAY });
  assert.match((await go(code, 'ana1234567')).body.error, /adivinar/); assert.equal((await go(code)).body.user.username, 'ana'); assert.equal((await c.get('/api/auth/devices')).body.devices.length, 1); assert.equal((await ana.get('/api/auth/devices')).status, 401); assert.equal((await s.client().login('ana')).status, 401); assert.equal((await go(code)).status, 404);
  assert.equal((await oga.get('/api/auth/devices')).status, 200); const late = await ask(); s.at.t += DAY; assert.equal((await go(late.code)).status, 404);
});
test('T24-C8 · probar en serie tiene límite en todas las entradas', async (t) => {
  for (const [what, go] of Object.entries({
    login: (c, i) => c.post('/api/auth/login', { username: `nadie${i}`, password: 'mala' }), invite: (c) => c.post('/api/auth/invite', { code: 'ABCD-EFGH-JKMN' }), register: (c) => c.post('/api/auth/register', { code: 'ABCD-EFGH-JKMN', username: 'eva', password: NEW }), reset: (c) => c.post('/api/auth/reset', { code: 'ABCD-EFGH-JKMN', password: NEW }),
    password: (c) => c.patch('/api/auth/password', { current: 'mala', password: NEW }), confirm: (c) => c.post('/api/auth/confirm', { password: 'mala' }),
  })) {
    const s = await start(t, { LOGIN_MAX_ATTEMPTS: '3' }), c = await s.enter(), r = await Promise.all(Array.from({ length: 6 }, (_, i) => go(c, i))); assert.equal(r.filter((x) => x.status === 429).length, 3, what);
  }
  // Con la invitación buena, equivocarse al rellenar no cierra la puerta.
  const s = await start(t, { LOGIN_MAX_ATTEMPTS: '3' }), { code } = await invite(await s.enter()); for (let i = 0; i < 6; i++) assert.equal((await register(s, code, 'eva', 'corta')).status, 400); assert.equal((await register(s, code, 'eva')).status, 200);
});
test('T24-C9 · la orden del servidor pide decir qué se hace, y crear no toca una cuenta que ya existe', async (t) => {
  const s = await start(t), c = await s.enter(), run = (...a) => execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'src/account.js', ...a], { env: { ...process.env, DATA_DIR: s.dir }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), bad = (re, ...a) => assert.throws(() => run(...a), (e) => e.status === 1 && re.test(e.stderr) && !e.stdout, a.join(' '));
  bad(/Uso:/); bad(/Uso:/, 'oga'); bad(/Uso:/, 'crear'); bad(/Uso:/, 'toString', 'oga'); bad(/Ya existe.*no se ha tocado/, 'crear', 'OGA'); bad(/No existe/, 'clave', 'ana'); bad(/No existe/, 'admin', 'ana'); bad(/Usuario:/, 'crear', 'x'); assert.equal((await c.get('/api/auth/devices')).status, 200); assert.equal((await s.client().login()).status, 200);
  const key = (out) => /Contraseña: (.*)/.exec(out)[1]; assert.equal((await s.client().login('ana', { password: key(run('crear', 'Ana')) })).body.user.admin, false); const fresh = key(run('clave', 'oga')); assert.equal((await c.get('/api/auth/devices')).status, 401); assert.equal((await c.login('oga', { password: fresh })).status, 200);
  s.db.run("UPDATE users SET blocked_at=1 WHERE username='ana'"); assert.match(run('lista'), /^ana · bloqueada\noga · administra\n$/); run('admin', 'ana'); assert.match(run('lista'), /^ana · administra\n/);
});
test('las invitaciones sin usar se ven y se anulan, y tienen tope', async (t) => {
  const s = await start(t), oga = await s.enter(), a = await invite(oga, { note: 'Ana', days: 30 }), list = async () => (await oga.get('/api/admin/invites')).body.invites; for (const bad of [{ note: 'x'.repeat(61) }, { note: 5 }, { days: 365 }]) assert.equal((await oga.post('/api/admin/invites', bad)).status, 400);
  const [seen] = await list(); assert.deepEqual([seen.id, seen.note, seen.username, seen.expiresAt], [a.id, 'Ana', null, a.expiresAt]); assert.ok(!JSON.stringify(seen).includes(a.code)); assert.equal((await oga.delete(`/api/admin/invites/${a.id}`)).status, 200); assert.equal((await oga.delete(`/api/admin/invites/${a.id}`)).status, 404); assert.deepEqual(await list(), []); assert.equal((await register(s, a.code, 'ana')).status, 404);
  for (let i = 0; i < 50; i++) await invite(oga); assert.equal((await oga.post('/api/admin/invites', {})).status, 409);
});
