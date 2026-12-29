/** Crea una cuenta o le pone una contraseña nueva, que enseña una sola vez. Se usa desde scripts/cuenta.sh. */
import path from 'node:path';
import { randomPassword, setAccount } from './auth.js';
import { loadConfig } from './config.js';
import { openDb } from './db.js';

const config = loadConfig(), db = openDb(path.join(config.dataDir, 'gym.db')), user = (process.argv[2] ?? config.user).toLowerCase(), password = randomPassword();
try { const created = await setAccount(db, user, password); console.log(`${created ? 'Cuenta creada' : 'Contraseña cambiada; sus dispositivos tienen que volver a entrar'}\nUsuario: ${user}\nContraseña: ${password}`); }
catch (e) { console.error(e.message); process.exitCode = 1; } finally { db.close(); }
