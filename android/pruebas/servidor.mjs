/** El servidor de verdad, en este equipo, para las pruebas del móvil. Desde el móvil emulado se llega a él por 10.0.2.2. */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { view } from '../../shared/src/ops.js';
import { until } from './movil.mjs';

const node = ['--disable-warning=ExperimentalWarning'];
export function createServer(port, more = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-')), env = { ...process.env, PORT: String(port), DATA_DIR: dir, ACCOUNT_USER: 'oga', STATIC_DIR: '/nada', ...more }; let run, admin;
  return {
    dir,
    async start() { run = spawn('node', [...node, 'backend/src/server.js'], { env, stdio: 'ignore' }); await until('el servidor responde', async () => (await fetch(`http://127.0.0.1:${port}/api/health`)).ok); },
    async halt() { run.kill(); await new Promise((r) => { run.once('exit', r); }); },
    async end() { await this.halt(); fs.rmSync(dir, { recursive: true, force: true }); },
    password: () => fs.readFileSync(path.join(dir, 'clave-inicial'), 'utf8').trim(),
    renew: () => /Contraseña: (.+)/.exec(execFileSync('node', [...node, 'backend/src/account.js', 'clave', 'oga'], { env, encoding: 'utf8' }))[1],
    url: `http://10.0.2.2:${port}`,
    /** Una petición de quien administra, con su propio acceso. */
    async admin(method, route, body) {
      const call = async (m, r, b, key) => { const a = await fetch(`http://127.0.0.1:${port}/api${r}`, { method: m, headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: b && JSON.stringify(b) }); if (!a.ok) throw new Error(`${r}: ${a.status} ${await a.text()}`); return a.json(); };
      admin ??= (await call('POST', '/auth/login', { username: 'oga', password: this.password(), app: true, label: 'Pruebas' })).key; return call(method, route, body, admin);
    },
    async invite() { return (await this.admin('POST', '/admin/invites', { note: '', days: 1 })).code; },
    /** Lo que tiene guardado de un tipo de dato. */
    stored(entity) { const db = new DatabaseSync(path.join(dir, 'gym.db'), { readOnly: true }); try { return db.prepare('SELECT body FROM records WHERE entity = ?').all(entity).map((r) => view(JSON.parse(r.body))).filter(Boolean); } finally { db.close(); } },
    async enter(app, password = this.password()) { await app.see('Dirección de tu servidor'); await type(app, 'Dirección de tu servidor', `10.0.2.2:${port}`); await type(app, 'Usuario', 'oga'); await type(app, 'Contraseña', password); await app.tap('Entrar'); },
  };
}
/** Escribe en el campo que tenga esa etiqueta. */
export const type = (app, label, text) => app.eval(`(() => { const i = [...document.querySelectorAll('label')].find((l) => l.innerText.trim().split('\\n')[0] === ${JSON.stringify(label)}), f = i.querySelector('input') ?? document.getElementById(i.htmlFor); f.value = ${JSON.stringify(text)}; for (const e of ['input', 'change']) f.dispatchEvent(new Event(e, { bubbles: true })); })()`);
