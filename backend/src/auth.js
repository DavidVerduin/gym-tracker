import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { hashPassword, verifyPassword } from './lib/password.js';
import { createLimiter } from './lib/ratelimit.js';
import { fail, need, newId, sha } from './lib/util.js';

const COOKIE = 'gym_session', SEEN_MS = 60_000;
export const FIRST_KEY = 'clave-inicial';
const publicUser = (u) => ({ id: u.id, username: u.username });
export const randomPassword = () => crypto.randomBytes(9).toString('base64url');

export function checkPassword(v) {
  need(typeof v === 'string' && v.length >= 8, 'La contraseña debe tener al menos 8 caracteres');
  need(v.length <= 200, 'La contraseña es demasiado larga');
  return v;
}

/** Crea la cuenta o, si ya existe, le cambia la contraseña y cierra sus dispositivos. No hay registro: solo se llega aquí desde el servidor. */
export async function setAccount(db, username, password) {
  need(/^[a-z0-9._-]{3,30}$/.test(username), 'Usuario: de 3 a 30 letras sin acento, números, punto y guiones');
  const hash = await hashPassword(checkPassword(password)), old = db.get('SELECT id FROM users WHERE username=?', username);
  if (!old) db.run('INSERT INTO users VALUES (?,?,?,?)', newId(), username, hash, Date.now());
  else db.tx(() => { db.run('UPDATE users SET password_hash=? WHERE id=?', hash, old.id); db.run('DELETE FROM keys WHERE user_id=?', old.id); });
  return !old;
}
/** La cuenta del primer arranque. */
export async function ensureAccount(db, config) {
  if (db.get('SELECT 1 FROM users')) return;
  const password = config.password || randomPassword();
  await setAccount(db, config.user, password);
  if (config.password) return;
  fs.writeFileSync(path.join(config.dataDir, FIRST_KEY), password + '\n', { mode: 0o600 });
  console.log(`[cuenta] creada «${config.user}»; su contraseña está en ${FIRST_KEY}, en la carpeta de datos`);
}

/** La web entra con una cookie que el navegador no deja leer; la APK, con una llave propia que manda en cada petición. Las dos se pueden retirar. */
export function createAuth(db, config, now = Date.now) {
  const ttl = config.sessionDays * 864e5;
  // Secure solo si la petición llegó por HTTPS: así también se puede entrar por la red local.
  const cookie = (res, value, maxAge) => res.setHeader('Set-Cookie', `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${res.req.secure ? '; Secure' : ''}`);
  const tokenOf = (req) => (req.headers.authorization ? { kind: 'app', token: /^Bearer ([\w-]{43})$/.exec(req.headers.authorization)?.[1] } : { kind: 'web', token: new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`).exec(req.headers.cookie || '')?.[1] });

  /** Deja en la petición quién la hace, o nada. Con uso, el acceso se alarga: no debe pedir la contraseña cada poco. */
  function identify(req, res) {
    const { kind, token } = tokenOf(req), t = now();
    const k = token && db.get('SELECT k.*, u.username, u.password_hash FROM keys k JOIN users u ON u.id=k.user_id WHERE k.token_hash=? AND k.kind=?', sha(token), kind);
    if (!k || k.expires_at <= t) return;
    req.key = k.id; req.user = { id: k.user_id, username: k.username, password_hash: k.password_hash };
    if (t - k.last_seen > SEEN_MS) db.run('UPDATE keys SET last_seen=? WHERE id=?', t, k.id);
    if (k.expires_at - t >= ttl / 2) return;
    db.run('UPDATE keys SET expires_at=? WHERE id=?', t + ttl, k.id);
    if (kind === 'web') cookie(res, token, Math.floor(ttl / 1000));
  }
  const requireUser = (req, res, next) => { identify(req, res); if (!req.user) fail(401, 'Inicia sesión para continuar'); next(); };

  const origins = createLimiter({ max: config.loginMaxAttempts, windowMs: config.loginWindowMs, now });
  const accounts = createLimiter({ max: config.loginMaxAttempts * 10, windowMs: config.loginWindowMs, now });
  const guard = (lim, key) => { const wait = lim.blocked(key); need(!wait, `Demasiados intentos. Prueba dentro de ${Math.ceil(wait / 60)} min`, 429); };

  const r = Router();
  r.get('/session', (req, res) => { identify(req, res); res.json({ user: req.user ? publicUser(req.user) : null }); });

  r.post('/login', async (req, res) => {
    const { app = false, label = '' } = req.body, username = String(req.body.username ?? '').trim().toLowerCase().slice(0, 60);
    need(typeof app === 'boolean' && typeof label === 'string' && label.length <= 60, 'Petición no válida');
    // Por origen, y por usuario con más margen: así un tercero no deja fuera a nadie con unos pocos fallos.
    guard(origins, req.ip); guard(accounts, username);
    // Se cuenta antes de comprobar: si no, muchas peticiones a la vez se saltarían el límite.
    origins.hit(req.ip); accounts.hit(username);
    const u = db.get('SELECT * FROM users WHERE username=?', username);
    if (!(await verifyPassword(String(req.body.password ?? '').slice(0, 200), u?.password_hash))) fail(401, 'Usuario o contraseña incorrectos');
    origins.reset(req.ip); accounts.reset(username);
    const token = crypto.randomBytes(32).toString('base64url'), t = now();
    db.run('DELETE FROM keys WHERE expires_at<=?', t);
    db.run('INSERT INTO keys VALUES (?,?,?,?,?,?,?,?)', newId(), sha(token), u.id, app ? 'app' : 'web', label || (app ? 'APK' : 'Navegador'), t, t, t + ttl);
    if (!app) cookie(res, token, Math.floor(ttl / 1000));
    res.json({ user: publicUser(u), ...(app ? { key: token } : {}) });
  });

  r.post('/logout', (req, res) => { identify(req, res); if (req.key) db.run('DELETE FROM keys WHERE id=?', req.key); if (!req.headers.authorization) cookie(res, '', 0); res.json({ ok: true }); });

  r.get('/devices', requireUser, (req, res) => res.json({ devices: db.all('SELECT id, kind, label, created_at createdAt, last_seen lastSeen FROM keys WHERE user_id=? AND expires_at>? ORDER BY last_seen DESC, id', req.user.id, now()).map((k) => ({ ...k, current: k.id === req.key })) }));
  r.delete('/devices/:id', requireUser, (req, res) => { need(db.run('DELETE FROM keys WHERE id=? AND user_id=?', req.params.id, req.user.id).changes, 'Ese dispositivo ya no está', 404); res.json({ ok: true }); });

  r.patch('/password', requireUser, async (req, res) => {
    const who = `clave:${req.user.id}`; guard(origins, who); origins.hit(who);
    if (!(await verifyPassword(String(req.body.current ?? '').slice(0, 200), req.user.password_hash))) fail(403, 'La contraseña actual no es correcta');
    origins.reset(who);
    const hash = await hashPassword(checkPassword(req.body.password));
    db.tx(() => { db.run('UPDATE users SET password_hash=? WHERE id=?', hash, req.user.id); db.run('DELETE FROM keys WHERE user_id=? AND id<>?', req.user.id, req.key); }); // los demás dispositivos vuelven a entrar
    fs.rmSync(path.join(config.dataDir, FIRST_KEY), { force: true });
    res.json({ ok: true });
  });
  return { router: r, requireUser };
}
