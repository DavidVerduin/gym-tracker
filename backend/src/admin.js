import { Router } from 'express';
import { cleanUser } from '../../shared/src/account.js';
import { checkFree, createInvite } from './accounts.js';
import { fail, need } from './lib/util.js';

const DAY = 864e5, MANY = 50;
/** Hace cuánto se tuvo que poner la contraseña en este dispositivo para poder administrar. */
export const CONFIRM_MS = 15 * 60_000;

/** Gestión de las cuentas. Quien administra ve quién hay y cuándo entró, nunca lo que entrena ni su contraseña. */
export function createAdmin({ db, now = Date.now, log = console }) {
  const r = Router(), say = (req, what) => log.info?.(`[cuentas] «${req.user.username}» ${what}`);
  r.use((req, _res, next) => {
    if (!req.user.admin) fail(403, 'Solo para quien administra', 'admin');
    if (now() - req.user.confirmedAt > CONFIRM_MS) fail(403, 'Vuelve a poner tu contraseña', 'confirm');
    next();
  });
  const find = (id) => db.get('SELECT id, username, admin, blocked_at FROM users WHERE id=?', id) ?? fail(404, 'Esa cuenta ya no existe');
  /** Hace los cambios y comprueba que quede alguien al mando. Si no, no se hace ninguno. */
  const change = (fn) => db.tx(() => { fn(); need(db.get('SELECT 1 FROM users WHERE admin=1 AND blocked_at IS NULL'), 'Tiene que quedar alguien que administre', 409); });

  r.get('/accounts', (req, res) => res.json({ accounts: db.all(`SELECT u.id, u.username, u.admin, u.blocked_at blocked, u.created_at createdAt, COUNT(k.id) devices, MAX(k.last_seen) lastSeen
    FROM users u LEFT JOIN keys k ON k.user_id=u.id AND k.expires_at>? GROUP BY u.id ORDER BY u.username`, now()).map((u) => ({ ...u, admin: Boolean(u.admin), blocked: Boolean(u.blocked), you: u.id === req.user.id })) }));

  r.patch('/accounts/:id', (req, res) => {
    const u = find(req.params.id), { username, admin, blocked } = req.body, me = u.id === req.user.id;
    need([admin, blocked].every((x) => x === undefined || typeof x === 'boolean') && (username === undefined || typeof username === 'string') && [username, admin, blocked].some((x) => x !== undefined), 'Petición no válida');
    need(!me || !blocked, 'No puedes bloquear tu propia cuenta', 409);
    change(() => {
      if (username !== undefined) db.run('UPDATE users SET username=? WHERE id=?', checkFree(db, cleanUser(username), u.id), u.id);
      if (admin !== undefined) db.run('UPDATE users SET admin=? WHERE id=?', Number(admin), u.id);
      if (blocked !== undefined) db.run('UPDATE users SET blocked_at=? WHERE id=?', blocked ? (u.blocked_at ?? now()) : null, u.id);
      if (blocked) db.run('DELETE FROM keys WHERE user_id=?', u.id);
      // Quien deja de administrar no deja invitaciones abiertas.
      if (blocked || admin === false) db.run('DELETE FROM invites WHERE created_by=? OR user_id=?', u.id, blocked ? u.id : '');
    });
    say(req, `cambia «${u.username}»: ${JSON.stringify({ username, admin, blocked })}`); res.json({ ok: true });
  });
  // Con el nombre escrito: borrar una cuenta borra todo lo que ha entrenado. No es DELETE porque Android no manda datos con él.
  r.post('/accounts/:id/delete', (req, res) => {
    const u = find(req.params.id); need(u.id !== req.user.id, 'No puedes borrar tu propia cuenta', 409); need(cleanUser(req.body.username) === u.username, 'El nombre no coincide');
    change(() => db.run('DELETE FROM users WHERE id=?', u.id)); say(req, `borra «${u.username}»`); res.json({ ok: true });
  });
  r.post('/accounts/:id/password', (req, res) => {
    const u = find(req.params.id); need(!u.blocked_at, 'Desbloquea antes la cuenta', 409);
    const invite = createInvite(db, { by: req.user.id, user: u.id, ttl: DAY, now: now() }); say(req, `da a «${u.username}» un enlace para poner otra contraseña`); res.json(invite);
  });

  r.get('/invites', (_req, res) => res.json({ invites: db.all('SELECT i.id, i.note, i.created_at createdAt, i.expires_at expiresAt, u.username FROM invites i LEFT JOIN users u ON u.id=i.user_id WHERE i.expires_at>? ORDER BY i.created_at DESC, i.id', now()) }));
  r.post('/invites', (req, res) => {
    const { note = '', days = 7 } = req.body; need(typeof note === 'string' && note.length <= 60 && [1, 7, 30].includes(days), 'Petición no válida');
    need(db.get('SELECT COUNT(*) n FROM invites WHERE expires_at>?', now()).n < MANY, 'Hay demasiadas invitaciones sin usar. Anula alguna', 409);
    const invite = createInvite(db, { by: req.user.id, note: note.trim(), ttl: days * DAY, now: now() }); say(req, 'crea una invitación'); res.json(invite);
  });
  r.delete('/invites/:id', (req, res) => { need(db.run('DELETE FROM invites WHERE id=?', req.params.id).changes, 'Esa invitación ya no está', 404); say(req, 'anula una invitación'); res.json({ ok: true }); });
  return r;
}
