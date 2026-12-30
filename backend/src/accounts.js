/** Las cuentas y sus enlaces de un solo uso. Aquí no se mira quién lo pide: eso es cosa de `auth.js` y `admin.js`. */
import crypto from 'node:crypto';
import { CODE_LENGTH, CODE_LETTERS, cleanCode, passwordProblem, userProblem } from '../../shared/src/account.js';
import { hashPassword } from './lib/password.js';
import { fail, need, newId, sha } from './lib/util.js';

export const NO_INVITE = 'Esa invitación no vale: puede que ya se haya usado o que haya caducado. Pide otra';
const TAKEN = 'Ese usuario ya está cogido. Prueba con otro';

/** Al azar y que pase sus propias reglas. */
export function randomPassword() { for (;;) { const p = crypto.randomBytes(9).toString('base64url'); if (!passwordProblem(p)) return p; } }
export function checkPassword(v, username) { const bad = passwordProblem(v, username); need(!bad, bad); return v; }
export function checkFree(db, username, except = '') { const bad = userProblem(username); need(!bad, bad); if (db.get('SELECT 1 FROM users WHERE username=? AND id<>?', username, except)) fail(409, TAKEN, 'user'); return username; }

export async function createAccount(db, username, password, { admin = false, now = Date.now, before = () => {} } = {}) {
  checkFree(db, username); const hash = await hashPassword(checkPassword(password, username));
  // Mientras se calculaba, otra petición ha podido coger el nombre o gastar la invitación: se vuelve a mirar, y o entra todo o nada.
  return db.tx(() => {
    before(); checkFree(db, username); const id = newId();
    db.run('INSERT INTO users(id,username,password_hash,created_at,admin) VALUES (?,?,?,?,?)', id, username, hash, now(), Number(admin)); return id;
  });
}
/** Le pone otra contraseña y cierra sus dispositivos, menos el que se diga. */
export async function setPassword(db, user, password, { keep = '', before = () => {} } = {}) {
  const hash = await hashPassword(checkPassword(password, user.username));
  db.tx(() => { before(); db.run('UPDATE users SET password_hash=? WHERE id=?', hash, user.id); db.run('DELETE FROM keys WHERE user_id=? AND id<>?', user.id, keep); });
}

/** Crea un enlace y devuelve su código, que no se puede volver a ver. Para una cuenta solo vale el último. */
export function createInvite(db, { by, user = null, note = '', ttl, now }) {
  const code = Array.from(crypto.randomBytes(CODE_LENGTH), (b) => CODE_LETTERS[b & 31]).join(''), id = newId(), expiresAt = now + ttl;
  db.tx(() => { db.run('DELETE FROM invites WHERE expires_at<=? OR user_id=?', now, user); db.run('INSERT INTO invites VALUES (?,?,?,?,?,?,?)', id, sha(code), user, note, by, now, expiresAt); });
  return { id, code, expiresAt };
}
/** La invitación de ese código, si todavía vale, con el nombre de la cuenta si es para cambiar una contraseña. */
export function findInvite(db, text, now) {
  const code = cleanCode(text);
  return (code && db.get('SELECT i.id, i.user_id, i.expires_at, u.username FROM invites i LEFT JOIN users u ON u.id=i.user_id WHERE i.code_hash=? AND i.expires_at>? AND u.blocked_at IS NULL', sha(code), now)) || null;
}
/** La gasta. Va dentro de la misma transacción que lo que permite: si aquello falla, sigue valiendo. */
export const useInvite = (db, invite, now) => { if (!db.run('DELETE FROM invites WHERE id=? AND expires_at>?', invite.id, now).changes) fail(404, NO_INVITE, 'invite'); };
