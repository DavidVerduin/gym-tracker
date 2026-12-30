import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { cleanUser } from '../../shared/src/account.js';
import { createAccount, findInvite, NO_INVITE, randomPassword, setPassword, useInvite } from './accounts.js';
import { hashPassword, isOld, verifyPassword } from './lib/password.js';
import { createLimiter } from './lib/ratelimit.js';
import { fail, need, newId, sha } from './lib/util.js';

const COOKIE = 'gym_session', SEEN_MS = 60_000;
export const FIRST_KEY = 'clave-inicial';
const publicUser = (u) => ({ id: u.id, username: u.username, admin: Boolean(u.admin) });

/** La cuenta del primer arranque, que administra el servidor. */
export async function ensureAccount(db, config) {
  if (db.get('SELECT 1 FROM users')) return;
  const password = config.password || randomPassword();
  await createAccount(db, config.user, password, { admin: true });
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

  /** La contraseña del primer arranque deja de estar en un fichero en cuanto su cuenta tiene otra. */
  const forget = (id) => { if (db.get('SELECT id FROM users ORDER BY created_at, id LIMIT 1').id === id) fs.rmSync(path.join(config.dataDir, FIRST_KEY), { force: true }); };

  /** Deja en la petición quién la hace, o nada. Con uso, el acceso se alarga: no debe pedir la contraseña cada poco. */
  function identify(req, res) {
    const { kind, token } = tokenOf(req), t = now();
    const k = token && db.get('SELECT k.*, u.username, u.password_hash, u.admin FROM keys k JOIN users u ON u.id=k.user_id WHERE k.token_hash=? AND k.kind=? AND u.blocked_at IS NULL', sha(token), kind);
    if (!k || k.expires_at <= t) return;
    req.key = k.id; req.user = { id: k.user_id, username: k.username, password_hash: k.password_hash, admin: k.admin, confirmedAt: k.confirmed_at };
    if (t - k.last_seen > SEEN_MS) db.run('UPDATE keys SET last_seen=? WHERE id=?', t, k.id);
    if (k.expires_at - t >= ttl / 2) return;
    db.run('UPDATE keys SET expires_at=? WHERE id=?', t + ttl, k.id);
    if (kind === 'web') cookie(res, token, Math.floor(ttl / 1000));
  }
  const requireUser = (req, res, next) => { identify(req, res); if (!req.user) fail(401, 'Inicia sesión para continuar'); next(); };

  const origins = createLimiter({ max: config.loginMaxAttempts, windowMs: config.loginWindowMs, now });
  const accounts = createLimiter({ max: config.loginMaxAttempts * 10, windowMs: config.loginWindowMs, now });
  const guard = (lim, key) => { const wait = lim.blocked(key); need(!wait, `Demasiados intentos. Prueba dentro de ${Math.ceil(wait / 60)} min`, 429); };

  /** El dispositivo que entra, tal como se presenta. */
  const deviceOf = ({ app = false, label = '' }) => { need(typeof app === 'boolean' && typeof label === 'string' && label.length <= 60, 'Petición no válida'); return { app, label }; };
  /** Le da acceso a este dispositivo. */
  function open(res, u, { app, label }) {
    const token = crypto.randomBytes(32).toString('base64url'), t = now();
    db.run('DELETE FROM keys WHERE expires_at<=?', t);
    db.run('INSERT INTO keys(id,token_hash,user_id,kind,label,created_at,last_seen,expires_at,confirmed_at) VALUES (?,?,?,?,?,?,?,?,?)', newId(), sha(token), u.id, app ? 'app' : 'web', label || (app ? 'APK' : 'Navegador'), t, t, t + ttl, t);
    if (!app) cookie(res, token, Math.floor(ttl / 1000));
    res.json({ user: publicUser(u), ...(app ? { key: token } : {}) });
  }
  /** Contraseña de quien ya está dentro, con el mismo límite de intentos. */
  async function mine(req, password) {
    const who = `clave:${req.user.id}`; guard(origins, who); origins.hit(who);
    if (!(await verifyPassword(password, req.user.password_hash))) fail(403, 'La contraseña actual no es correcta', 'password');
    origins.reset(who);
  }
  /** La invitación que trae la petición. Solo cuentan como intentos los códigos que no existen: equivocarse al elegir la contraseña no gasta ninguno. */
  function invited(req, reset) {
    guard(origins, req.ip); const i = findInvite(db, req.body.code, now());
    if (!i || (reset !== undefined && Boolean(i.user_id) !== reset)) { origins.hit(req.ip); fail(404, NO_INVITE, 'invite'); }
    return i;
  }

  const r = Router();
  r.get('/session', (req, res) => { identify(req, res); res.json({ user: req.user ? publicUser(req.user) : null }); });

  r.post('/login', async (req, res) => {
    const who = deviceOf(req.body), username = cleanUser(req.body.username), password = req.body.password;
    // Por origen, y por usuario con más margen: así un tercero no deja fuera a nadie con unos pocos fallos.
    guard(origins, req.ip); guard(accounts, username);
    // Se cuenta antes de comprobar: si no, muchas peticiones a la vez se saltarían el límite.
    origins.hit(req.ip); accounts.hit(username);
    const u = db.get('SELECT * FROM users WHERE username=?', username);
    if (!(await verifyPassword(password, u?.password_hash))) fail(401, 'Usuario o contraseña incorrectos');
    origins.reset(req.ip); accounts.reset(username);
    if (u.blocked_at) fail(403, 'Esta cuenta está bloqueada. Habla con quien administra el servidor', 'blocked');
    if (isOld(u.password_hash)) db.run('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?', await hashPassword(password), u.id, u.password_hash);
    // Entre medias la han podido borrar o bloquear.
    open(res, db.get('SELECT * FROM users WHERE id=? AND blocked_at IS NULL', u.id) ?? fail(401, 'Usuario o contraseña incorrectos'), who);
  });

  // Para qué es un código, antes de rellenar nada.
  r.post('/invite', (req, res) => { const i = invited(req); res.json({ kind: i.user_id ? 'password' : 'account', username: i.username, expiresAt: i.expires_at }); });
  r.post('/register', async (req, res) => {
    const who = deviceOf(req.body), invite = invited(req, false), id = await createAccount(db, cleanUser(req.body.username), req.body.password, { now, before: () => useInvite(db, invite, now()) });
    open(res, db.get('SELECT * FROM users WHERE id=?', id), who);
  });
  r.post('/reset', async (req, res) => {
    const who = deviceOf(req.body), invite = invited(req, true), u = { id: invite.user_id, username: invite.username };
    await setPassword(db, u, req.body.password, { before: () => useInvite(db, invite, now()) });
    accounts.reset(u.username); forget(u.id); open(res, db.get('SELECT * FROM users WHERE id=?', u.id), who);
  });

  r.post('/logout', (req, res) => { identify(req, res); if (req.key) db.run('DELETE FROM keys WHERE id=?', req.key); if (!req.headers.authorization) cookie(res, '', 0); res.json({ ok: true }); });

  r.get('/devices', requireUser, (req, res) => res.json({ devices: db.all('SELECT id, kind, label, created_at createdAt, last_seen lastSeen FROM keys WHERE user_id=? AND expires_at>? ORDER BY last_seen DESC, id', req.user.id, now()).map((k) => ({ ...k, current: k.id === req.key })) }));
  r.delete('/devices/:id', requireUser, (req, res) => { need(db.run('DELETE FROM keys WHERE id=? AND user_id=?', req.params.id, req.user.id).changes, 'Ese dispositivo ya no está', 404); res.json({ ok: true }); });

  r.patch('/password', requireUser, async (req, res) => {
    await mine(req, req.body.current); await setPassword(db, req.user, req.body.password, { keep: req.key }); forget(req.user.id); res.json({ ok: true }); // los demás dispositivos vuelven a entrar
  });
  // Antes de administrar: que quien tiene el dispositivo en la mano sea quien dice ser.
  r.post('/confirm', requireUser, async (req, res) => { await mine(req, req.body.password); db.run('UPDATE keys SET confirmed_at=? WHERE id=?', now(), req.key); res.json({ ok: true }); });
  return { router: r, requireUser };
}
