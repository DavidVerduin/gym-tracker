import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { openRoutes, syncRoutes } from '../../shared/client/routes.js';
import { SyncError } from '../../shared/client/sync.js';
import { decodeRoute, encodeRoute, MAX_ROUTE } from '../../shared/src/route.js';
import { openDb } from '../src/db.js';
import { restoreCopy, takeCopy } from '../src/lib/copies.js';
import { PASSWORD, start } from './helpers.js';

/** Una ruta inventada: una recta hacia el norte de `n` puntos. */
const line = (n = 5, source = 'baro', lat = 40) => encodeRoute({ source, secs: n * 10, spots: Array.from({ length: n }, (_, i) => ({ t: i * 10, lat: lat + i * 3e-4, lon: -3.5, d: i * 33, alt: 600 + (i % 7), via: '' })) });
const put = (c, id, text, at) => c.req('PUT', `/api/routes/${id}`, { text, at }), top = async (c) => (await c.post('/api/sync', { protocol: 2, user: c.user.id, device: 'aaaaaaaa', cursor: 0, groups: [] })).body.routes;
/** Un dispositivo con sus rutas. `cut(n)` corta la red en la petición número n: antes de que llegue o cuando ya ha llegado. */
function device(c, idb = new IDBFactory()) {
  const store = openRoutes(idb, 'rutas'), net = { n: 0, cut: 0, after: false, asked: [] }; let seen = 0;
  const send = async (method, url, body) => {
    const lost = ++net.n === net.cut; if (lost && !net.after) throw new SyncError(0, 'sin red'); net.asked.push(`${method} ${url}`);
    const r = await c.req(method, `/api${url}`, body); if (lost) throw new SyncError(0, 'se perdió la respuesta'); return r;
  };
  return { store, net, get seen() { return seen; }, sync: async (last) => { net.n = 0; net.asked = []; await syncRoutes({ store, top: last === undefined ? await top(c) : last ?? undefined, seen: { get: () => seen, set: (n) => { seen = n; } }, send }); }, get: async (id) => (await store.get(id))?.text, waiting: async () => (await store.rows()).filter((r) => !r.sent).length };
}

test('T37-C1 · la ruta sube sola y repetir el envío no la duplica, se corte donde se corte', async (t) => {
  const s = await start(t), a = await s.enter(), b = await s.enter(); let n = 0;
  for (const after of [false, true]) for (const cut of [1, 2, 3, 4]) {
    const from = device(a), to = device(b), ids = [`ruta-${++n}`, `ruta-${++n}`]; await to.sync(); await from.sync(); for (const id of ids) await from.store.write(id, line(n + 2)); assert.equal(await from.waiting(), 2);
    Object.assign(from.net, { cut, after }); await from.sync().catch((e) => assert.equal(e.status, 0)); from.net.cut = 0; await from.sync(); assert.equal(await from.waiting(), 0, `corte ${cut}`);
    Object.assign(to.net, { cut, after }); await to.sync().catch((e) => assert.equal(e.status, 0)); to.net.cut = 0; await to.sync(); for (const id of ids) assert.equal(await to.get(id), line(n + 2));
    assert.equal(s.db.get('SELECT count(*) n FROM routes').n, n); await from.sync(); await to.sync(); assert.deepEqual([from.net.asked, to.net.asked], [[], []], 'sin cambios no se pide nada');
  }
});
test('T37-C1 · lo que cambia mientras se envía sigue pendiente', async (t) => {
  const s = await start(t), c = await s.enter(), d = device(c); await d.store.write('ruta-1', line(3)); const last = await top(c);
  const send = async (m, u, b) => { const r = await c.req(m, `/api${u}`, b); if (m === 'PUT') await d.store.write('ruta-1', null); return r; }; await syncRoutes({ store: d.store, top: last, seen: { get: () => 0, set: () => {} }, send }); assert.deepEqual([await d.waiting(), await d.get('ruta-1')], [1, null]);
  await d.sync(); assert.equal(await d.waiting(), 0); assert.equal((await c.get('/api/routes/ruta-1')).status, 404);
});
test('T37-C2 · cada cuenta ve solo sus rutas, y quien administra tampoco las ve', async (t) => {
  const s = await start(t), admin = await s.enter(), ana = await s.enter('ana'), luis = await s.enter('luis'); assert.equal((await put(ana, 'ruta-1', line(), 10)).status, 200);
  for (const c of [admin, luis]) { assert.deepEqual((await c.get('/api/routes')).body, { routes: [] }); assert.equal((await c.get('/api/routes/ruta-1')).status, 404); assert.equal(await top(c), 0); }
  assert.equal((await put(luis, 'ruta-1', line(9), 99)).status, 200); assert.equal((await ana.get('/api/routes/ruta-1')).body.text, line(), 'el mismo nombre en otra cuenta es otra ruta'); assert.ok(!JSON.stringify((await admin.get('/api/admin/accounts')).body).includes('ruta'));
  const out = s.client(); for (const r of [await out.get('/api/routes'), await out.get('/api/routes/ruta-1'), await put(out, 'ruta-1', null, 100)]) assert.equal(r.status, 401); assert.equal((await ana.get('/api/routes/ruta-1')).status, 200);
});
test('T37-C4 · borrar la ruta la borra del servidor y de los demás, y gana lo último que se hizo', async (t) => {
  const s = await start(t), a = device(await s.enter()), b = device(await s.enter()); await a.store.write('ruta-1', line(4, 'gps')); await a.sync(); await b.sync(); assert.ok(await b.get('ruta-1'));
  // Uno la borra y el otro, sin enterarse, le corrige la altura solo: sigue borrada.
  await a.store.write('ruta-1', null); await b.store.improve('ruta-1', line(4, 'map')); await a.sync(); await b.sync(); await a.sync(); assert.deepEqual([await a.get('ruta-1'), await b.get('ruta-1'), await b.waiting()], [null, null, 0]); assert.equal(s.db.get('SELECT body FROM routes').body, null, 'del servidor también');
  // Deshacer el borrado la devuelve en los dos, aunque el reloj vaya atrasado.
  await a.store.write('ruta-1', line(4, 'gps'), 5); await a.sync(); await b.sync(); assert.equal(await b.get('ruta-1'), line(4, 'gps')); await b.store.improve('ruta-1', line(4, 'map')); await b.sync(); await a.sync(); assert.equal(await a.get('ruta-1'), line(4, 'map')); assert.equal(await a.store.improve('no-está', line()), null);
});
test('T37-C4 · borrar la cuenta borra sus rutas y ninguna más', async (t) => {
  const s = await start(t), admin = await s.enter(), ana = await s.enter('ana'); await put(ana, 'ruta-1', line(), 1); await put(admin, 'ruta-2', line(), 1);
  assert.equal((await admin.post('/api/auth/confirm', { password: PASSWORD })).status, 200); assert.equal((await admin.post(`/api/admin/accounts/${ana.user.id}/delete`, { username: 'ana' })).status, 200); assert.deepEqual(s.db.all('SELECT id FROM routes').map((x) => x.id), ['ruta-2']);
});
test('T37-C5 · las rutas van en la copia de seguridad y vuelven con ella, y el móvil sube lo que falte después', async (t) => {
  const s = await start(t), c = await s.enter(), d = device(c), dir = path.join(s.dir, 'copias'), file = path.join(s.dir, 'otra', 'gym.db'); fs.mkdirSync(dir); fs.mkdirSync(path.dirname(file)); await d.store.write('ruta-1', line(6)); await d.sync(); takeCopy(path.join(s.dir, 'gym.db'), dir, '2026-03-01');
  await d.store.write('ruta-2', line(7)); await d.store.write('ruta-1', null); await d.sync(); assert.equal(restoreCopy(dir, '2026-03-01', file, path.join(s.dir, 'aparte')), false);
  const old = openDb(file), was = old.all('SELECT * FROM routes').map((x) => ({ ...x })); old.close(); assert.deepEqual(was.map((x) => [x.id, x.body]), [['ruta-1', line(6)]]); assert.ok(decodeRoute(was[0].body));
  s.db.run('DELETE FROM routes'); for (const x of was) s.db.run('INSERT INTO routes VALUES (?,?,?,?,?)', x.user_id, x.id, x.body, x.at, x.seq); // el servidor, vuelto a aquel día
  await d.sync(); assert.deepEqual(s.db.all('SELECT id, body FROM routes ORDER BY id').map((x) => [x.id, x.body]), [['ruta-1', null], ['ruta-2', line(7)]]); assert.equal(await d.waiting(), 0);
});
test('T37-C6 · rechaza una ruta estropeada, enorme o de otra cosa, y no guarda nada', async (t) => {
  const s = await start(t), c = await s.enter(), good = line(400), chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let k = 7; const rnd = (n) => (k = (k * 48271) % 2147483647) % n;
  for (let i = 0; i < 60; i++) { const j = 4 + rnd(good.length - 12), bad = good.slice(0, j) + chars[(chars.indexOf(good[j]) + 1 + rnd(62)) % 64] + good.slice(j + 1); assert.equal((await put(c, 'ruta-1', i % 2 ? bad : Array.from({ length: 4 * (1 + rnd(90)) }, () => chars[rnd(64)]).join(''), 1)).status, 400); }
  for (const text of ['', 'hola', good.slice(4), good.slice(0, -4), '<svg onload=alert(1)>', 5, {}, [], undefined, true]) assert.equal((await put(c, 'ruta-1', text, 1)).status, 400, String(text));
  for (const at of [0, -1, 1.5, '1', null, undefined, 1e300]) assert.equal((await put(c, 'ruta-1', good, at)).status, 400, String(at)); assert.equal((await put(c, 'x', good, 1)).status, 400); assert.equal((await c.get('/api/routes?after=-1')).status, 400); assert.equal((await c.get('/api/routes?after=hola')).status, 400);
  assert.equal((await put(c, 'ruta-1', 'A'.repeat(MAX_ROUTE + 4), 1)).status, 413); assert.equal((await put(c, 'ruta-1', 'A'.repeat(21_000_000), 1)).status, 413); assert.equal(s.db.get('SELECT count(*) n FROM routes').n, 0);
  // Justo en el límite sí cabe: unas veinte horas con un punto por segundo.
  let n = 100_000, big = line(n, 'baro', 0); while (big.length > MAX_ROUTE) big = line((n = Math.floor(n * 0.97)), 'baro', 0); assert.ok(big.length > MAX_ROUTE * 0.9, `${big.length}`); assert.equal((await put(c, 'ruta-1', big, 1)).status, 200); assert.equal((await c.get('/api/routes/ruta-1')).body.text, big);
});
test('T37-C7 · con un servidor que aún no guarda rutas, la app espera sin pedir nada y sin perderlas', async (t) => {
  const s = await start(t), c = await s.enter(), d = device(c); await d.store.write('ruta-1', line()); await d.sync(null); assert.deepEqual([d.net.asked, await d.waiting(), await d.get('ruta-1')], [[], 1, line()]); await d.sync(); assert.equal(await d.waiting(), 0); assert.equal((await c.get('/api/routes/ruta-1')).body.text, line());
  // Aunque haya dicho que sí las guarda: si al subirla contesta que eso no existe, no se da por subida.
  let old = true; const e = device(Object.assign(Object.create(c), { req: async (m, ...a) => (old && m === 'PUT' ? { status: 404, body: {} } : c.req(m, ...a)) })); await e.store.write('ruta-2', line()); await e.sync(5); assert.equal(await e.waiting(), 1); old = false; await e.sync(); assert.equal(await e.waiting(), 0); assert.equal((await c.get('/api/routes/ruta-2')).body.text, line());
});
test('T38-C4 · lo que se sabe de cada ruta se guarda aparte, se pone al día con ella y se rehace si falta', async () => {
  const idb = new IDBFactory(), old = await openDbOf(idb, 1); await old.put({ id: 'de-antes', text: line(120), sent: true, at: 1 }); await old.put({ id: 'rota', text: 'AAAA', sent: true, at: 1 }); await old.put({ id: 'borrada', text: null, sent: false, at: 1 }); old.close();
  const seen = [], store = openRoutes(idb, 'rutas', (l) => seen.push(l)), by = async () => Object.fromEntries((await store.lights()).map((l) => [l.id, l])), a = await by(); assert.deepEqual(Object.keys(a).sort(), ['borrada', 'de-antes', 'rota']); assert.deepEqual([a['de-antes'].brief.dist, a['de-antes'].brief.secs, a['de-antes'].here, a['de-antes'].source], [119 * 33, 1200, true, 'baro']); assert.deepEqual([a.rota.brief, a.borrada.brief, a.borrada.here, a.borrada.sent], [null, null, false, false]); assert.deepEqual(await by(), a);
  // Marcarla como subida no obliga a leerla; cambiarla o borrarla, sí.
  await store.change('de-antes', (r) => ({ ...r, sent: false })); assert.equal(seen.at(-1).sent, false); assert.deepEqual(seen.at(-1).brief, a['de-antes'].brief); await store.write('de-antes', line(200)); assert.equal((await by())['de-antes'].brief.dist, 199 * 33); await store.write('de-antes', null); assert.deepEqual([(await by())['de-antes'].brief, (await by())['de-antes'].here], [null, false]);
  // Hecho con las cuentas de otra versión: se rehace.
  await store.write('otra', line(50)); await store.close(); const db = await openDbOf(idb, 2), l = await db.brief('otra'); await db.keep({ ...l, brief: { ...l.brief, v: 0, dist: 1 } }); db.close(); const again = openRoutes(idb, 'rutas'); assert.equal((await again.lights()).find((x) => x.id === 'otra').brief.dist, 49 * 33);
});
/** La base de un dispositivo, abierta a mano como la dejaría esa versión de la aplicación. */
async function openDbOf(idb, version) {
  const wait = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }), o = idb.open('rutas', version); o.onupgradeneeded = () => o.result.createObjectStore('routes', { keyPath: 'id' }); const db = await wait(o), of = (name) => db.transaction(name, 'readwrite').objectStore(name);
  return { put: (r) => wait(of('routes').put(r)), brief: (id) => wait(of('briefs').get(id)), keep: (l) => wait(of('briefs').put(l)), close: () => db.close() };
}
