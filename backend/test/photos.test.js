import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { isCardio } from '../../shared/src/cardio.js';
import { CATALOG } from '../../shared/src/exercises.js';
import { catalogId, download } from '../src/catalog-photos.js';
import { start } from './helpers.js';

const jpeg = (n = 0, size = 300) => { const b = Buffer.alloc(size, n); b.set([0xff, 0xd8, 0xff]); return b; };
const put = (c, id, b) => c.req('PUT', `/api/photos/${id}`, { data: b.toString('base64') });

test('una foto propia se guarda una vez y solo la ve su cuenta', async (t) => {
  const s = await start(t), a = await s.enter('ana'), b = await s.enter('luis'), raw = async (c, id) => { const r = await fetch(`${s.base}/api/photos/${id}`, { headers: { cookie: c.cookie } }); return { status: r.status, type: r.headers.get('content-type'), body: Buffer.from(await r.arrayBuffer()) }; };
  assert.equal((await put(a, 'foto-1', jpeg(1))).status, 200); assert.equal((await put(a, 'foto-1', jpeg(2))).status, 200, 'repetir no falla');
  const got = await raw(a, 'foto-1'); assert.deepEqual([got.status, got.type, got.body.equals(jpeg(1))], [200, 'image/jpeg', true]); assert.equal((await raw(b, 'foto-1')).status, 404); assert.equal((await raw({ cookie: '' }, 'foto-1')).status, 401);
  assert.equal((await put(a, 'c-plank', jpeg())).status, 400); assert.equal((await put(a, 'foto-2', Buffer.from('<svg onload=alert(1)>'.repeat(20)))).status, 400); assert.equal((await put(a, 'foto-2', jpeg(0, 1_000_001))).status, 413);
  assert.equal((await a.req('PUT', '/api/photos/foto-2', {})).status, 400); assert.equal((await a.get('/api/photos/x')).status, 400); assert.equal((await s.client().req('PUT', '/api/photos/foto-3', { data: '' })).status, 401);
});
test('las del catálogo salen de la carpeta del servidor, solo con la sesión iniciada', async (t) => {
  const s = await start(t), a = await s.enter(); assert.equal((await a.get('/api/photos/c-plank')).status, 404); fs.mkdirSync(path.join(s.dir, 'catalogo')); fs.writeFileSync(path.join(s.dir, 'catalogo', 'c-plank.jpg'), jpeg()); fs.writeFileSync(path.join(s.dir, 'c-fuera.jpg'), jpeg());
  assert.equal((await fetch(`${s.base}/api/photos/c-plank`)).status, 401); assert.equal((await fetch(`${s.base}/api/photos/c-plank`, { headers: { cookie: a.cookie } })).status, 200); for (const id of ['..%2Fc-fuera', 'c-..%2F..%2Fgym.db']) assert.equal((await a.get(`/api/photos/${id}`)).status, 400, id);
});

/** Servidor de fotos de mentira que deja de contestar tras `limit` peticiones. */
async function source(t) {
  const names = ['Plank', 'Barbell_Squat', 'Deadlift_with_Bands', '3_4_Sit-Up', 'Bench_Dips', 'Face_Pull', 'Farmers_Walk', 'Arnold_Dumbbell_Press', 'Pushups', 'Crunches'], bare = ['Ab_Roller'], asked = [], state = { limit: Infinity };
  const server = http.createServer((q, r) => {
    if (q.url.endsWith('exercises.json')) return r.end(JSON.stringify([...names.map((id) => ({ id, images: [`${id}/0.jpg`, `${id}/1.jpg`] })), ...bare.map((id) => ({ id, images: [] })), { id: 'Yoga_Fuera_Del_Catalogo', images: ['x/0.jpg'] }]));
    if (asked.length >= state.limit) return r.destroy(); asked.push(q.url); r.end(jpeg());
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gym-')), 'catalogo'); t.after(() => { server.closeAllConnections(); server.close(); fs.rmSync(path.dirname(dir), { recursive: true, force: true }); });
  return { names, bare, asked, state, dir, run: () => download({ dir, source: `http://127.0.0.1:${server.address().port}`, log: () => {}, atOnce: 2, tries: 2, waitMs: 1 }) };
}
test('T29-C9 · la descarga trae también las fotos de cardio y no pide las que no existen', async (t) => {
  const s = await source(t); s.names.push('Rowing_Stationary', 'Bicycling_Stationary', 'Running_Treadmill'); s.bare.push('Trail_Running_Walking'); const cardio = CATALOG.filter((x) => isCardio(x.measure)); assert.equal(cardio.length, 35); for (const n of [...s.names.slice(-3), ...s.bare.slice(-1)]) assert.ok(cardio.some((x) => x.id === catalogId(n)), n);
  const r = await s.run(); assert.deepEqual([r.total, r.done, r.failed], [13, 13, 0]); assert.ok(fs.existsSync(path.join(s.dir, 'c-rowing-stationary.jpg'))); assert.ok(!fs.existsSync(path.join(s.dir, 'c-trail-running-walking.jpg')));
});
test('T06-C6 · si se corta la descarga de fotos, repetirla continúa donde estaba', async (t) => {
  const s = await source(t); for (const n of s.names) assert.ok(CATALOG.some((x) => x.id === catalogId(n)), n);
  s.state.limit = 4; const cut = await s.run(); assert.deepEqual([cut.total, cut.done, cut.failed], [10, 4, 6]); assert.equal(fs.readdirSync(s.dir).filter((f) => f.endsWith('.jpg')).length, 4); assert.equal(fs.readdirSync(s.dir).length, 4, 'no queda nada a medias');
  s.state.limit = Infinity; const rest = await s.run(); assert.deepEqual([rest.done, rest.failed], [6, 0]); assert.equal(s.asked.length, 10); assert.equal(new Set(s.asked).size, 10, 'ninguna se pide dos veces'); assert.deepEqual((await s.run()).done, 0);
});
