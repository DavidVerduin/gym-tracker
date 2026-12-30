/** Las cuentas desde el servidor, para cuando no se puede desde la aplicación. Se usa con scripts/cuenta.sh. Las contraseñas salen al azar y se enseñan una sola vez. */
import path from 'node:path';
import { cleanUser } from '../../shared/src/account.js';
import { createAccount, randomPassword, setPassword } from './accounts.js';
import { loadConfig } from './config.js';
import { openDb } from './db.js';

const HELP = `Uso: scripts/cuenta.sh <orden> [usuario]
  lista              qué cuentas hay
  crear <usuario>    una cuenta nueva
  clave <usuario>    otra contraseña para una cuenta que ya existe; sus dispositivos tienen que volver a entrar
  admin <usuario>    que administre las demás, y la desbloquea si lo estaba`;
const [order, name] = process.argv.slice(2), username = cleanUser(name), db = openDb(path.join(loadConfig().dataDir, 'gym.db')), password = randomPassword();
const user = () => db.get('SELECT * FROM users WHERE username=?', username), known = () => { const u = user(); if (!u) throw new Error(`No existe la cuenta «${username}»`); return u; };
const orders = {
  lista: () => db.all('SELECT * FROM users ORDER BY username').map((u) => `${u.username}${u.admin ? ' · administra' : ''}${u.blocked_at ? ' · bloqueada' : ''}`).join('\n'),
  async crear() { if (user()) throw new Error(`Ya existe la cuenta «${username}» y no se ha tocado. Para ponerle otra contraseña: scripts/cuenta.sh clave ${username}`); await createAccount(db, username, password); return `Cuenta creada\nUsuario: ${username}\nContraseña: ${password}`; },
  async clave() { await setPassword(db, known(), password); return `Contraseña cambiada; sus dispositivos tienen que volver a entrar\nUsuario: ${username}\nContraseña: ${password}`; },
  admin() { db.run('UPDATE users SET admin=1, blocked_at=NULL WHERE id=?', known().id); return `«${username}» administra las cuentas`; },
};
try { if (!Object.hasOwn(orders, order ?? '') || (order !== 'lista' && !username)) throw new Error(HELP); console.log(await orders[order]()); } catch (e) { console.error(e.message); process.exitCode = 1; } finally { db.close(); }
