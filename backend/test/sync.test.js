import assert from 'node:assert/strict';
import test from 'node:test';
import fc from 'fast-check';
import { openEngine } from '../../shared/client/engine.js';
import { createSync } from '../../shared/client/sync.js';
import { stampOf } from '../../shared/src/hlc.js';
import { applyOp, createOp, editOp } from '../../shared/src/ops.js';
import { rowsOf } from '../../shared/src/plan.js';
import { SCHEMA } from '../../shared/src/schema.js';
import { PROTOCOL } from '../../shared/src/version.js';
import { rebuild } from '../src/sync.js';
import { device, SESSION, start } from './helpers.js';

const byId = (a, b) => (a.id < b.id ? -1 : 1), all = (e) => Object.keys(SCHEMA).flatMap((x) => e.all(x)).sort(byId);
const server = (s, user) => { const out = [...rebuild(s.db, user).values()].sort(byId); assert.deepEqual(s.db.all('SELECT body FROM records WHERE user_id=? ORDER BY id', user).map((r) => JSON.parse(r.body)), out, 'los registros coinciden con el histórico'); return out; };

test('lo apuntado sin red llega al otro dispositivo, y también lo borrado y lo deshecho', async (t) => {
  const s = await start(t), c = await s.enter('oga', { app: true }), a = await device(c), b = await device(await s.enter()); a.net.mode = 'down'; const id = await a.add({ note: 'bien' }); await a.edit(id, { start: 90 }); await assert.rejects(a.sync(), { status: 0 }); assert.equal(a.engine.pending, 2); assert.equal(a.get(id).start, 90);
  a.net.mode = 'ok'; await a.sync(); assert.equal(a.engine.pending, 0); await b.sync(); assert.equal(b.get(id).start, 90); assert.equal(b.get(id).note, 'bien');
  await b.engine.run([{ do: 'delete', id }]); await b.sync(); await a.sync(); assert.equal(a.get(id), null); await b.engine.undo(); await b.sync(); await a.sync(); assert.equal(a.get(id).start, 90); server(s, c.user.id);
});
test('T05-C1 · respuesta perdida o envío repetido: nada se duplica', async (t) => {
  const s = await start(t), c = await s.enter(), a = await device(c); await a.sync(); const n = () => s.db.get('SELECT COUNT(*) n FROM ops').n;
  const id = await a.add(); a.net.mode = 'lost'; await assert.rejects(a.sync()); assert.equal(n(), 1); assert.equal(a.engine.pending, 1, 'sin confirmación sigue pendiente'); a.net.mode = 'twice'; await a.edit(id, { start: 3 }); await a.sync(); assert.equal(n(), 2); assert.equal(a.engine.pending, 0); assert.equal(a.get(id).start, 3);
  const b = await device(c); await b.sync(); assert.equal(b.engine.all('session').length, 1);
});
test('T05-C1 · propiedad: tres dispositivos, red mala y acciones al azar acaban iguales, sin duplicar ni perder nada', async (t) => {
  const s = await start(t); let n = 0;
  const step = fc.record({ d: fc.nat(2), what: fc.constantFrom('add', 'add', 'edit', 'edit', 'edit', 'delete', 'undo', 'redo', 'sync', 'sync', 'bad', 'pack'), i: fc.nat(9), v: fc.integer({ min: 1, max: 9 }), net: fc.constantFrom('ok', 'ok', 'down', 'lost', 'twice') });
  await fc.assert(fc.asyncProperty(fc.array(step, { minLength: 5, maxLength: 40 }), async (steps) => {
    const c = await s.enter(`azar${++n}`); let clock = Date.now(); const devs = await Promise.all([0, -4000, 4000].map((skew) => device(c, { now: () => clock + skew }))), created = new Set(), removed = new Set();
    for (const x of steps) {
      const d = devs[x.d]; clock += 7; const l = d.engine.all('session').map((m) => m.id).sort(), id = l[x.i % (l.length || 1)];
      if (x.what === 'add') created.add(await d.add({ start: x.v })); else if (x.what === 'bad') await d.add({ template: 'no-existe' }); else if (x.what === 'pack') await d.engine.pack(0, x.i);
      else if (x.what === 'sync') { d.net.mode = x.net; await d.sync().catch((e) => { if (e.status !== 0) throw e; }); }
      else if (x.what === 'undo' || x.what === 'redo') { await d.engine[x.what]({ force: x.v > 5 }); for (const k of created) removed.add(k); }
      else if (id) { if (x.what === 'edit') await d.edit(id, x.v % 2 ? { start: x.v } : { note: `n${x.v}`, start: x.v }); else { await d.engine.run([{ do: 'delete', id }]); removed.add(id); } }
    }
    for (const d of devs) d.net.mode = 'ok'; for (let i = 0; i < 2; i++) for (const d of devs) await d.sync();
    server(s, c.user.id); for (const d of devs) { assert.equal(d.engine.pending, 0); assert.deepEqual(all(d.engine), all(devs[0].engine)); }
    // Al reabrir, la copia en bloque con lo que ha cambiado después da lo mismo que los datos sueltos.
    for (const d of devs) { const again = await openEngine({ name: 'x', idb: d.idb }); assert.deepEqual(all(again), all(d.engine)); again.close(); }
    for (const k of created) if (!removed.has(k)) assert.ok(devs[0].get(k), 'lo que nadie borró sigue ahí'); for (const d of devs) d.engine.close();
  }), { includeErrorInReport: true, numRuns: Number(process.env.FC_RUNS ?? 40), ...(process.env.FC_SEED ? { seed: Number(process.env.FC_SEED) } : {}) });
});
test('T05-C2 · una cuenta nunca ve ni cambia datos de otra', async (t) => {
  const s = await start(t), u = await s.enter('ana'), v = await s.enter('luis'), a = await device(u), b = await device(v), id = await a.add({ note: 'secreto' }); await a.sync(); await b.sync(); assert.equal(b.get(id), null);
  const st = (n) => stampOf(n, 0, 'zzzzzz'), r = applyOp(null, createOp('session', id, SESSION, { id: 'op-01', group: 'gr-01', stamp: st(1) })), send = (op) => v.post('/api/sync', { protocol: PROTOCOL, user: v.user.id, device: 'zzzzzz', cursor: 0, groups: [{ group: op.group, ops: [op] }] });
  const edit = await send(editOp(r, { start: 1 }, { id: 'op-02', group: 'gr-02', stamp: st(Date.now()) })); assert.match(edit.body.acks[0].error, /no existe/); assert.ok(!JSON.stringify(edit.body).includes('secreto'));
  const link = await send(createOp('item', 'item-ajeno', { session: id, exercise: 'c-press', order: 0, plan: '1:1:' }, { id: 'op-03', group: 'gr-03', stamp: st(Date.now()) })); assert.match(link.body.acks[0].error, /session/);
  // El mismo identificador en dos cuentas son dos datos distintos.
  assert.equal((await send(createOp('session', id, { ...SESSION, note: 'de luis' }, { id: 'op-04', group: 'gr-04', stamp: st(Date.now()) }))).body.acks[0].error, undefined); await a.sync(); assert.equal(a.get(id).note, 'secreto'); await b.sync(); assert.equal(b.get(id).note, 'de luis');
  const { devices } = (await u.get('/api/auth/devices')).body; assert.equal((await v.delete(`/api/auth/devices/${devices[0].id}`)).status, 404); assert.equal((await u.get('/api/auth/devices')).status, 200);
  for (const [m, url] of [['post', '/api/sync'], ['get', '/api/auth/devices'], ['delete', '/api/auth/devices/x'], ['patch', '/api/auth/password']]) assert.equal((await s.client()[m](url, m === 'get' ? undefined : {})).status, 401, url);
});
test('T05-C2 · si se entra con otra cuenta, lo pendiente de la anterior no se sube a ella', async (t) => {
  const s = await start(t), c = await s.enter('ana'), a = await device(c), id = await a.add({ note: 'de ana' }); await s.enter('luis'); await c.login('luis');
  await assert.rejects(a.sync(), { status: 401, message: /otra cuenta/ }); assert.equal(a.engine.pending, 1); assert.equal(a.get(id).note, 'de ana'); assert.equal(s.db.get('SELECT COUNT(*) n FROM ops').n, 0);
});
test('T05-C3 · la llave de un dispositivo retirado deja de valer al momento, y lo pendiente no se pierde', async (t) => {
  const s = await start(t), web = await s.enter(), app = await s.enter('oga', { app: true, label: 'Pixel' }), a = await device(app); await a.sync(); const id = await a.add({ note: 'pendiente' });
  const { devices } = (await web.get('/api/auth/devices')).body, mine = devices.find((d) => d.label === 'Pixel'); assert.deepEqual([mine.kind, mine.current, devices.find((d) => d.current).kind], ['app', false, 'web']); assert.ok(!JSON.stringify(devices).includes('hash'));
  assert.equal((await web.delete(`/api/auth/devices/${mine.id}`)).status, 200); await assert.rejects(a.sync(), { status: 401, message: /Inicia sesión/ }); assert.equal(a.engine.pending, 1); assert.equal(a.get(id).note, 'pendiente');
  await app.login('oga', { app: true }); await a.sync(); assert.equal(a.engine.pending, 0); const b = await device(web); await b.sync(); assert.equal(b.get(id).note, 'pendiente');
});
test('el servidor rechaza un grupo: se quita entero, lo que dependía de él también, y el resto sigue', async (t) => {
  const s = await start(t), a = await device(await s.enter()), ok1 = await a.add();
  const { created: [bad] } = await a.engine.run([{ do: 'create', entity: 'session', fields: { ...SESSION, template: 'no-existe' } }, { do: 'edit', id: ok1, changes: { start: 5 } }]); await a.edit(bad, { start: 7 }); const ok2 = await a.add({ start: 8 }); assert.equal(a.get(ok1).start, 5);
  await a.sync(); assert.equal(a.get(bad), null); assert.equal(a.get(ok1).start, 1200, 'el grupo se deshace entero'); assert.equal(a.get(ok2).start, 8); assert.equal(a.engine.pending, 0);
  const p = await a.engine.problems(); assert.deepEqual(p.map((x) => x.error), ['No existe lo que indica «template»', 'El dato que se cambia no existe']); assert.equal(a.engine.rejected, 2); await a.engine.dismiss(p[0].group); assert.equal(a.engine.rejected, 1);
  await a.engine.undo(); assert.equal(a.get(ok2), null); await a.engine.undo(); assert.equal(a.get(ok1), null, 'lo rechazado ya no está en la pila de deshacer');
});
test('un ejercicio del catálogo no hace falta que esté en los datos; uno propio, sí', async (t) => {
  const s = await start(t), a = await device(await s.enter()), id = await a.add(), item = (exercise) => a.engine.run([{ do: 'create', entity: 'item', fields: { session: id, exercise, order: 0, plan: '60000:10:' } }]);
  await item('c-press-banca'); await item('propio-inventado'); await a.sync(); assert.deepEqual((await a.engine.problems()).map((x) => x.error), ['No existe lo que indica «exercise»']); assert.equal(a.engine.all('item').length, 1);
});
test('reloj adelantado: corrige sus marcas y no gana por ello', async (t) => {
  const s = await start(t), c = await s.enter(), b = await device(c), a = await device(c, { now: () => Date.now() + 30 * 864e5 }), id = await b.add(); await b.sync();
  a.net.mode = 'down'; const mine = await a.add(); await a.edit(mine, { start: 6 }); await a.engine.run([{ do: 'delete', id: mine }]); await a.engine.undo(); a.net.mode = 'ok'; await a.sync(); assert.equal(a.get(mine).start, 6); assert.equal(a.get(id).start, 1200); assert.equal(a.engine.pending, 0);
  await a.edit(id, { start: 1 }); await a.sync(); await b.sync(); assert.equal(b.get(id).start, 1); await new Promise((r) => setTimeout(r, 5)); await b.edit(id, { start: 2 }); await b.sync(); await a.sync(); assert.equal(a.get(id).start, 2); assert.ok(server(s, c.user.id).length);
});
/** Un cardio en la cinta de cuatro vueltas, sin apuntar ninguna. */
const LAP = 't450v10000+t150v12000', cardio = (item = {}) => [{ do: 'create', entity: 'exercise', id: 'cinta-1', fields: { name: 'Cinta de casa', muscles: 'quadriceps', measure: 'treadmill' } }, { do: 'create', entity: 'session', id: 'sesion-1', fields: SESSION }, { do: 'create', entity: 'item', id: 'correr-1', fields: { session: 'sesion-1', exercise: 'cinta-1', order: 0, plan: Array(4).fill(LAP).join(';'), ...item } }];
const lap = (id, slot, legs = LAP) => ({ do: 'create', entity: 'set', id, fields: { item: 'correr-1', slot, at: 5, legs } });
test('T28-C4 · el servidor guarda el cardio y rechaza los datos imposibles, aunque la app los dejara pasar', async (t) => {
  const s = await start(t), c = await s.enter(), a = await device(c); await a.engine.run(cardio()); await a.engine.run([lap('vuelta-1', 0), lap('vuelta-2', 1, 'd5000t1800i10')]); await a.sync(); assert.deepEqual([a.engine.pending, a.engine.rejected], [0, 0]);
  const send = async (entity, id, fields, n) => { const op = createOp(entity, id, fields, { id: `op-${n}`, group: `gr-${n}`, stamp: stampOf(n, 0, 'zzzzzz') }), r = await c.post('/api/sync', { protocol: PROTOCOL, user: c.user.id, device: 'zzzzzz', cursor: 0, groups: [{ group: op.group, ops: [op] }] }); assert.equal(r.status, 200); return r.body.acks[0].error ?? null; };
  let n = 10; for (const legs of ['d1', 'd1000000', 't86400', 'v100', 'v150000', 'i400', 'c20000', 'l99', Array(10).fill('t60').join('+')]) assert.equal(await send('set', `bien-${++n}`, { item: 'correr-1', slot: 2, at: 1, legs }, n), null, legs);
  for (const legs of ['', 'd0', 'd1000001', 't86401', 'v99', 'v150001', 'i401', 'c20001', 'l100', 'd5000t1800v10000', '60000:10:', Array(11).fill('t60').join('+'), 5]) assert.match(await send('set', `mal-${++n}`, { item: 'correr-1', slot: 2, at: 1, legs }, n), /legs/, String(legs));
  for (const plan of ['t0', 't60;60000:10:', Array(31).fill('t60').join(';')]) assert.match(await send('item', `mal-${++n}`, { session: 'sesion-1', exercise: 'cinta-1', order: 1, plan }, n), /plan/, plan); assert.match(await send('exercise', `mal-${++n}`, { name: 'Otro', muscles: 'quadriceps', measure: 'cardio' }, n), /measure/);
  assert.equal(s.db.get("SELECT count(*) n FROM records WHERE id LIKE 'mal-%'").n, 0); server(s, c.user.id);
});
test('T28-C5 · dos dispositivos apuntan sin conexión vueltas del mismo cardio y se conservan todas', async (t) => {
  const s = await start(t), c = await s.enter(), a = await device(c), b = await device(c); await a.engine.run(cardio()); await a.sync(); await b.sync(); a.net.mode = b.net.mode = 'down';
  // La primera, los dos a la vez y distinta; después, cada uno las suyas. Uno además corrige lo que falta por hacer.
  await a.engine.run([lap('movil-0', 0)]); await a.engine.run([lap('movil-1', 1)]); await b.engine.run([lap('web-0', 0, 't450v10000+t150v12500')]); await b.engine.run([lap('web-2', 2)]); await b.engine.run([{ do: 'edit', id: 'correr-1', changes: { plan: Array(5).fill(LAP).join(';') } }]);
  a.net.mode = b.net.mode = 'ok'; for (const d of [a, b, a]) await d.sync(); const rows = (d) => rowsOf(d.get('correr-1'), d.engine.all('set')).map((r) => [r.slot, r.id, r.legs]);
  assert.deepEqual(rows(a), [[0, 'movil-0', LAP], [0, 'web-0', 't450v10000+t150v12500'], [1, 'movil-1', LAP], [2, 'web-2', LAP], [3, null, LAP], [4, null, LAP]]); assert.deepEqual(rows(b), rows(a)); assert.deepEqual([a.engine.rejected, b.engine.rejected], [0, 0]); server(s, c.user.id);
});
test('peticiones mal formadas', async (t) => {
  const s = await start(t), c = await s.enter(), ok = { protocol: PROTOCOL, user: c.user.id, device: 'aaaaaa', cursor: null, groups: [] }; assert.equal((await c.post('/api/sync', ok)).status, 200);
  for (const b of [{ protocol: undefined }, { protocol: '1' }, { device: 'X' }, { device: 3 }, { cursor: -1 }, { cursor: 'a' }, { cursor: undefined }, { groups: null }, { groups: [null] }, { groups: [{ group: 'x', ops: [] }] }, { groups: [{ ops: [1] }] }]) assert.equal((await c.post('/api/sync', { ...ok, ...b })).status, 400, JSON.stringify(b));
  assert.equal((await c.post('/api/sync', { ...ok, groups: [{ group: 'x', ops: Array(20_001).fill(0) }] })).status, 413); assert.equal((await c.post('/api/sync', '{mal')).status, 400);
  const op = createOp('session', 's-01', SESSION, { id: 'op-01', group: 'gr-01', stamp: stampOf(5, 0, 'aaaaaa') }), go = async (o, group = 'gr-01') => (await c.post('/api/sync', { ...ok, groups: [{ group, ops: [o] }] })).body.acks[0].error;
  assert.match(await go({ ...op, after: { ...SESSION, start: -1 } }), /start/); assert.match(await go(null), /no válida/); assert.match(await go(op, 'otro'), /no corresponde/); assert.match(await go({ ...op, stamp: stampOf(5, 0, 'bbbbbb') }), /no corresponde/); assert.equal(await go(op), undefined);
  assert.match(await go({ ...createOp('program', 's-01', { name: 'x', order: 0, perWeek: 3 }, { id: 'op-09', group: 'gr-01', stamp: stampOf(6, 0, 'aaaaaa') }) }), /otro tipo/);
});
test('una versión demasiado antigua recibe el aviso de actualizar y conserva lo pendiente', async (t) => {
  const s = await start(t, {}, { oldest: PROTOCOL + 1 }), a = await device(await s.enter()); await a.add(); await assert.rejects(a.sync(), { status: 426, message: /Actualízala/ }); assert.equal(a.engine.pending, 1);
});
test('mucho de golpe: por páginas y con un grupo grande', async (t) => {
  const s = await start(t), c = await s.enter(), a = await device(c), b = await device(c); await b.sync(); await a.engine.run(Array.from({ length: 2500 }, (_, i) => ({ do: 'create', entity: 'session', fields: { ...SESSION, start: i + 1 } }))); for (let i = 0; i < 3; i++) await a.add();
  await a.sync(); assert.equal(a.net.sent, 2, 'el grupo grande va solo'); b.net.sent = 0; await b.sync(); assert.equal(b.net.sent, 2, 'recibe en dos páginas'); assert.equal(b.engine.all('session').length, 2503); assert.deepEqual(all(a.engine), all(b.engine));
});
test('un fallo del servidor no pierde nada ni enseña detalles', async (t) => {
  const s = await start(t), a = await device(await s.enter()); await a.add(); const [p, q] = [a.sync(), a.sync()]; assert.equal(p, q, 'no se solapan'); await p; assert.equal(a.engine.pending, 0);
  await a.add(); s.db.raw.exec('ALTER TABLE ops RENAME TO otra'); await assert.rejects(a.sync(), { status: 500, message: 'Error interno' }); assert.equal(s.errors.length, 1); assert.equal(a.engine.pending, 1); s.db.raw.exec('ALTER TABLE otra RENAME TO ops'); await a.sync(); assert.equal(a.engine.pending, 0);
  const z = createSync({ engine: a.engine, user: '', send: async () => ({ status: 502, body: null }) }); await assert.rejects(z.sync(), { status: 502, message: /no ha podido/ });
});
test('un dispositivo reinstalado recupera todo', async (t) => { const s = await start(t), c = await s.enter(), a = await device(c), id = await a.add(); await a.sync(); await a.engine.destroy(); const b = await device(c, { idb: a.idb }); await b.sync(); assert.equal(b.get(id).start, 1200); });
