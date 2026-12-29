import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-'));
fs.writeFileSync(path.join(dir, 'index.html'), '<app-root></app-root>'); fs.writeFileSync(path.join(dir, 'main-ABCD1234.js'), '1');
const app = createApp({ config: loadConfig({ STATIC_DIR: dir, TRUST_PROXY: '127.0.0.1, ::1' }) });
const server = app.listen(0), url = (p) => `http://127.0.0.1:${server.address().port}${p}`;
after(() => { server.close(); fs.rmSync(dir, { recursive: true }); });

test('salud, con cabeceras de seguridad y sin caché', async () => {
  const r = await fetch(url('/api/health'));
  assert.equal((await r.json()).status, 'ok'); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.equal(r.headers.get('x-powered-by'), null);
  assert.match(r.headers.get('content-security-policy'), /default-src 'self'.*frame-ancestors 'none'/); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
});
test('la interfaz sale en cualquier dirección que no sea de la API', async () => {
  for (const p of ['/', '/ajustes', '/sesion/abc']) { const r = await fetch(url(p)); assert.equal(await r.text(), '<app-root></app-root>', p); }
  assert.equal((await fetch(url('/api/nada'))).status, 404); assert.equal((await fetch(url('/no-existe.js'))).status, 404);
  assert.match((await fetch(url('/main-ABCD1234.js'))).headers.get('cache-control'), /immutable/); assert.equal((await fetch(url('/index.html'))).headers.get('cache-control'), 'no-cache');
});
test('configuración por defecto', () => { const c = loadConfig({}); assert.equal(c.port, 4600); assert.deepEqual(c.trustProxy, []); assert.equal(loadConfig({ PORT: '5000' }).port, 5000); });
