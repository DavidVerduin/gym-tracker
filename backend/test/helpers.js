import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { IDBFactory } from 'fake-indexeddb';
import { openEngine } from '../../shared/client/engine.js';
import { createSync, SyncError } from '../../shared/client/sync.js';
import { createApp } from '../src/app.js';
import { createAccount } from '../src/accounts.js';
import { ensureAccount } from '../src/auth.js';
import { loadConfig } from '../src/config.js';
import { openDb } from '../src/db.js';

export const PASSWORD = 'clave-de-prueba';
/** Servidor real en un puerto libre con base temporal. Cada cliente guarda su cookie o su llave. */
export async function start(t, env = {}, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-')), config = loadConfig({ ACCOUNT_USER: 'oga', ACCOUNT_PASSWORD: PASSWORD, DATA_DIR: dir, STATIC_DIR: '/nonexistent', ...env }), db = openDb(path.join(dir, 'gym.db')), errors = [];
  await ensureAccount(db, config);
  const server = http.createServer(createApp({ db, config, log: { error: (...a) => errors.push(a) }, ...extra }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); fs.rmSync(dir, { recursive: true, force: true }); });
  const client = () => {
    const c = { cookie: '', key: '', setCookie: '', async req(method, url, body, headers = {}) {
      const r = await fetch(base + url, { method, headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(c.key ? { authorization: `Bearer ${c.key}` } : c.cookie ? { cookie: c.cookie } : {}), ...headers }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
      c.setCookie = r.headers.get('set-cookie') ?? ''; if (c.setCookie) c.cookie = c.setCookie.split(';')[0];
      return { status: r.status, body: await r.json().catch(() => null), headers: r.headers };
    } };
    for (const m of ['get', 'post', 'patch', 'delete']) c[m] = (u, b, h) => c.req(m.toUpperCase(), u, b, h);
    c.login = async (username = 'oga', { app = false, label, password = PASSWORD } = {}) => { const r = await c.post('/api/auth/login', { username, password, app, label }); if (r.body?.key) c.key = r.body.key; if (r.status === 200) c.user = r.body.user; return r; };
    return c;
  };
  const enter = async (username = 'oga', o) => { if (!db.get('SELECT 1 FROM users WHERE username=?', username)) await createAccount(db, username, PASSWORD); const c = client(), r = await c.login(username, o); if (r.status !== 200) throw new Error(`no entra: ${r.status}`); return c; };
  return { base, db, dir, config, client, enter, errors };
}

export const SESSION = { name: 'Empuje', start: 1200 };
/** Dispositivo completo contra el servidor real. `net` decide qué pasa con cada petición. */
export async function device(c, { now, idb = new IDBFactory(), label = 'Móvil' } = {}) {
  const engine = await openEngine({ name: 'x', idb, now }), net = { mode: 'ok', sent: 0 };
  const s = createSync({ engine, user: c.user.id, label, send: async (body) => {
    net.sent++; if (net.mode === 'down') throw new SyncError(0, 'sin red');
    const r = await c.post('/api/sync', body); if (net.mode === 'twice') await c.post('/api/sync', body); if (net.mode === 'lost') throw new SyncError(0, 'se perdió la respuesta');
    return r;
  } });
  const add = async (f = {}) => (await engine.run([{ do: 'create', entity: 'session', fields: { ...SESSION, ...f } }])).created[0];
  return { engine, net, idb, add, sync: () => s.sync(), edit: (id, changes) => engine.run([{ do: 'edit', id, changes }]), get: (id) => engine.get(id) };
}
