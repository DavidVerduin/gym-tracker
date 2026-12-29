import test from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import fc from 'fast-check';
import { openDb, req } from '../client/db.js';
import { openEngine, randomId } from '../client/engine.js';

const M = { start: 1200, name: 'Empuje' };
const open = (idb = new IDBFactory(), o = {}) => openEngine({ name: 'x', idb, ...o });
const add = async (e, f = {}) => (await e.run([{ do: 'create', entity: 'session', fields: { ...M, ...f } }])).created[0];

test('crear, editar, borrar; y al reabrir sigue todo', async () => {
  const idb = new IDBFactory(), e = await open(idb), id = await add(e); assert.equal(e.get(id).start, 1200); assert.equal(e.pending, 1);
  await e.run([{ do: 'edit', id, changes: { start: 5 } }]); assert.equal(await e.run([{ do: 'edit', id, changes: { start: 5 } }]), null, 'sin cambios no hay operación'); assert.equal(e.pending, 2);
  const two = await add(e); await e.run([{ do: 'delete', id: two }]); assert.deepEqual(e.all('session').map((m) => m.id), [id]); assert.deepEqual(e.all('exercise'), []);
  const { device } = e; e.close(); const f = await open(idb); assert.equal(f.device, device); assert.equal(f.get(id).start, 5); assert.equal(f.get(two), null); assert.equal(f.pending, 4); assert.ok(f.canUndo);
  const q = await f.queue(); assert.deepEqual(q.map((x) => x.ops[0].kind), ['create', 'edit', 'create', 'delete']); const st = q.flatMap((x) => x.ops.map((o) => o.stamp)); assert.deepEqual([...st].sort(), st);
});
test('deshacer y rehacer en cadena; un cambio nuevo vacía lo rehacible', async () => {
  const e = await open(), id = await add(e); for (const start of [2, 3]) await e.run([{ do: 'edit', id, changes: { start } }]);
  assert.ok(!e.canRedo); await e.undo(); assert.equal(e.get(id).start, 2); await e.undo(); assert.equal(e.get(id).start, 1200); assert.equal((await e.undo()).done, true); assert.equal(e.get(id), null); assert.ok(!e.canUndo);
  assert.deepEqual(await e.undo(), { done: false, clash: [], group: null, of: null });
  for (const v of [1200, 2, 3]) { assert.ok(e.canRedo); await e.redo(); assert.equal(e.get(id).start, v); } assert.ok(!e.canRedo); assert.equal((await e.redo()).done, false);
  await e.undo(); await e.run([{ do: 'edit', id, changes: { note: 'n' } }]); assert.ok(!e.canRedo); await e.undo(); assert.equal(e.get(id).note, null); assert.equal(e.get(id).start, 2);
});
test('un grupo se guarda y se deshace entero', async () => {
  const e = await open(), r = await e.run([{ do: 'create', entity: 'exercise', id: 'ocio', fields: { name: 'Mi máquina', muscles: 'chest', measure: 'weight' } }, { do: 'create', entity: 'session', id: 'mov1', fields: { ...M, template: 'ocio' } }, { do: 'edit', id: 'mov1', changes: { start: 7 } }]);
  assert.deepEqual(r.created, ['ocio', 'mov1']); assert.equal(e.get('mov1').start, 7); assert.equal((await e.queue()).length, 1); await e.undo(); assert.equal(e.get('ocio'), null); assert.equal(e.get('mov1'), null); await e.redo(); assert.equal(e.get('mov1').start, 7);
});
test('si algo falla a mitad, no queda nada a medias', async () => {
  const e = await open(), id = await add(e), before = JSON.stringify([e.all('session'), await e.queue(), await e.history()]);
  for (const bad of [{ do: 'edit', id, changes: { start: -1 } }, { do: 'edit', id: 'nada', changes: {} }, { do: 'create', entity: 'session', id, fields: M }, { do: 'create', entity: 'nada', fields: {} }, { do: 'delete', id: 'nada' }])
    await assert.rejects(e.run([{ do: 'edit', id, changes: { start: 99 } }, { do: 'create', entity: 'session', fields: M }, bad]), JSON.stringify(bad));
  assert.equal(JSON.stringify([e.all('session'), await e.queue(), await e.history()]), before);
  await e.run([{ do: 'delete', id }]); await assert.rejects(e.run([{ do: 'edit', id, changes: { start: 1 } }]), /ya no existe/); await e.run([{ do: 'restore', id }]); assert.equal(await e.run([{ do: 'restore', id }]), null); assert.equal(e.get(id).start, 1200);
});
test('T04-C1 · cerrar la aplicación a mitad de un guardado: o todo o nada', async () => {
  // Corta la transacción tras cada una de sus escrituras y comprueba que al reabrir los almacenes cuadran.
  const probe = await open(), { IDBObjectStore } = await import('fake-indexeddb'); const put = IDBObjectStore.prototype.put, addTo = IDBObjectStore.prototype.add; let left = Infinity, cuts = 0;
  const wrap = (f) => function (...a) { if (left-- <= 0) { this.transaction.abort(); throw new Error('corte'); } return f.apply(this, a); };
  probe.close(); IDBObjectStore.prototype.put = wrap(put); IDBObjectStore.prototype.add = wrap(addTo);
  try {
    for (let n = 0; n < 12; n++) {
      const idb = new IDBFactory(); left = Infinity; const e = await open(idb), id = await add(e); left = n; let ok = true;
      try { await e.run([{ do: 'edit', id, changes: { start: 5 } }, { do: 'create', entity: 'session', fields: M }]); } catch { ok = false; cuts++; }
      left = Infinity; e.close(); const f = await open(idb); assert.equal(f.get(id).start, ok ? 5 : 1200); assert.equal(f.all('session').length, ok ? 2 : 1); assert.equal((await f.queue()).length, ok ? 2 : 1); assert.equal((await f.history()).length, ok ? 3 : 1); assert.equal(f.pending, ok ? 3 : 1); f.close();
    }
  } finally { IDBObjectStore.prototype.put = put; IDBObjectStore.prototype.add = addTo; }
  assert.ok(cuts >= 6, `solo ${cuts} cortes`);
});
test('dos pestañas: no repiten marca y cada una ve lo de la otra', async () => {
  const idb = new IDBFactory(), chans = []; const chan = () => { const c = { onmessage: null, close() {}, postMessage(m) { for (const o of chans) if (o !== c) o.onmessage?.({ data: structuredClone(m) }); } }; chans.push(c); return c; };
  const a = await open(idb, { channel: chan(), now: () => 1000 }), b = await open(idb, { channel: chan(), now: () => 1000 }); assert.equal(a.device, b.device); let seen = 0; b.subscribe(() => seen++);
  await Promise.all([1, 2, 3, 4].flatMap((n) => [add(a, { start: n }), add(b, { start: n })])); await new Promise((r) => setTimeout(r, 50));
  assert.equal(a.all('session').length, 8); assert.equal(b.all('session').length, 8); assert.ok(seen > 4); const st = (await a.history()).map((h) => h.stamp); assert.equal(new Set(st).size, 8);
  await a.undo(); await new Promise((r) => setTimeout(r, 20)); assert.equal(b.all('session').length, 7); assert.ok(b.canRedo);
});
test('avisos: se puede dejar de escuchar', async () => { const e = await open(), got = []; const off = e.subscribe((ids) => got.push(ids)); const id = await add(e); off(); await add(e); assert.deepEqual(got, [[id]]); });
test('operaciones guardadas: de lo más reciente a lo más antiguo, con límite', async () => { const e = await open(); for (const n of [1, 2, 3]) await add(e, { start: n }); assert.deepEqual((await e.history(2)).map((h) => h.op.after.start), [3, 2]); assert.equal((await e.history())[0].status, 'pending'); });
test('deshacer desde el histórico un cambio antiguo avisa si se pisaría otro', async () => {
  const e = await open(), id = await add(e), a = await e.run([{ do: 'edit', id, changes: { start: 2, note: 'a' } }]); await e.run([{ do: 'edit', id, changes: { start: 3 } }]);
  const r = await e.undoGroup(a.group); assert.equal(r.done, false); assert.deepEqual(r.clash, [{ field: 'start', current: 3, target: 1200, id }]); assert.equal(e.get(id).start, 3); assert.equal(e.get(id).note, 'a');
  const f = await e.undoGroup(a.group, { force: true }); assert.deepEqual([f.done, f.clash], [true, []]); assert.equal(e.get(id).start, 1200); assert.equal(e.get(id).note, null); await e.undo(); assert.equal(e.get(id).start, 3);
  assert.equal((await e.undoGroup('no-existe')).done, false);
});
test('la pila de deshacer tiene un límite', async () => { const e = await open(), id = await add(e); for (let i = 1; i <= 105; i++) await e.run([{ do: 'edit', id, changes: { start: i } }]); let n = 0; while ((await e.undo()).done) n++; assert.equal(n, 100); assert.equal(e.get(id).start, 5); });
test('borrar los datos del dispositivo', async () => { const idb = new IDBFactory(), e = await open(idb); await add(e); await e.destroy(); const f = await open(idb); assert.equal(f.all('session').length, 0); assert.notEqual(f.device, e.device); });
test('propiedad: tras cualquier secuencia, deshacer todo vuelve al principio y rehacer todo al final', async () => {
  const act = fc.oneof(fc.record({ do: fc.constant('create'), start: fc.integer({ min: 1, max: 9 }) }), fc.record({ do: fc.constant('edit'), i: fc.nat(5), start: fc.integer({ min: 1, max: 9 }) }), fc.record({ do: fc.constant('delete'), i: fc.nat(5) }));
  await fc.assert(fc.asyncProperty(fc.array(act, { maxLength: 14 }), async (list) => {
    const e = await open(); for (const a of list) { const l = e.all('session'), id = l.length ? l[a.i % l.length]?.id : null; if (a.do === 'create') await add(e, { start: a.start }); else if (id) await e.run([a.do === 'edit' ? { do: 'edit', id, changes: { start: a.start } } : { do: 'delete', id }]); }
    const snap = () => e.all('session').map((m) => [m.id, m.start]).sort(), end = snap(); while ((await e.undo()).done); assert.deepEqual(snap(), []); while ((await e.redo()).done); assert.deepEqual(snap(), end); e.close();
  }), { numRuns: Math.min(60, Number(process.env.FC_RUNS ?? 60)) });
});

test('una pestaña con versión más nueva no se queda bloqueada', async () => {
  const idb = new IDBFactory(), e = await open(idb); await add(e);
  await new Promise((ok, ko) => { const r = idb.open('x', 3); r.onsuccess = ok; r.onerror = ko; r.onblocked = () => ko(new Error('bloqueada')); }); await assert.rejects(add(e));
  await assert.rejects(open(idb), { name: 'VersionError' });
});
test('sin canal ni identificador dado, cada dispositivo es distinto', () => { const l = new Set(Array.from({ length: 200 }, randomId)); assert.equal(l.size, 200); for (const x of l) assert.match(x, /^[0-9a-z]{24}$/); });
test('deshacer desde el histórico vacía lo rehacible y se puede deshacer', async () => {
  const e = await open(), a = await e.run([{ do: 'create', entity: 'session', fields: M }]); await add(e); await e.undo(); assert.ok(e.canRedo); await e.undoGroup(a.group); assert.ok(!e.canRedo); assert.equal(e.all('session').length, 0); await e.undo(); assert.equal(e.all('session').length, 1);
});
test('un grupo se deshace en orden inverso: dos cambios seguidos del mismo campo no chocan entre sí', async () => {
  const e = await open(), id = await add(e), g = await e.run([{ do: 'edit', id, changes: { start: 5 } }, { do: 'edit', id, changes: { start: 7 } }]); assert.deepEqual(await e.undoGroup(g.group).then((r) => [r.done, r.clash]), [true, []]); assert.equal(e.get(id).start, 1200); await e.undo(); assert.equal(e.get(id).start, 7); await e.undo(); assert.equal(e.get(id).start, 1200);
});
test('«set» crea, cambia o recupera según lo que haya', async () => {
  const e = await open(), set = (theme) => e.run([{ do: 'set', entity: 'prefs', id: 'preferencias', fields: { theme } }]); await set('menta'); assert.equal(e.get('preferencias').theme, 'menta'); assert.equal(await set('menta'), null); await set('noche'); assert.equal(e.get('preferencias').theme, 'noche'); await e.run([{ do: 'delete', id: 'preferencias' }]); await set('coral'); assert.equal(e.get('preferencias').theme, 'coral'); await e.undo(); assert.equal(e.get('preferencias'), null);
});
test('lo que no hace la persona a propósito se guarda y se envía, pero «Deshacer» no lo ve', async () => {
  const e = await open(), set = (/** @type {any} */ fields, /** @type {any} */ o) => e.run([{ do: 'set', entity: 'prefs', id: 'preferencias', fields }], o); await set({ theme: 'menta' }); const pending = e.pending; await set({ awake: true }, { track: false }); assert.equal(e.pending, pending + 1);
  await e.undo(); assert.deepEqual([e.get('preferencias'), e.canUndo], [null, false]);
});

/** Qué hay en la copia en bloque: cuántos datos y cuáles han cambiado después. */
const block = async (idb) => { const db = await openDb(idb, 'x', 2, () => {}), r = await db.tx(['block'], 'readonly', async (s) => [(await req(s.block.get('recs')))?.length ?? null, await req(s.block.get('loose')) ?? null]); db.close(); return r; };
test('la copia en bloque: se abre con ella y con lo que ha cambiado después, y se rehace o se tira cuando toca', async () => {
  const idb = new IDBFactory(), e = await open(idb), [a, b, c] = [await add(e), await add(e), await add(e)], same = async () => { const f = await open(idb), by = (x) => x.all('session').sort((p, q) => (p.id < q.id ? -1 : 1)); assert.deepEqual(by(f), by(e)); f.close(); };
  assert.equal(await e.pack(), false, 'con pocos datos no hace falta'); assert.deepEqual(await block(idb), [null, null]); assert.equal(await e.pack(3), true); assert.deepEqual(await block(idb), [3, []]); await same();
  await e.run([{ do: 'edit', id: a, changes: { start: 7 } }]); await e.run([{ do: 'edit', id: a, changes: { start: 8 } }]); await e.run([{ do: 'delete', id: b }]); const d = await add(e); assert.deepEqual(await block(idb), [3, [a, b, d]]); await same();
  assert.equal(await e.pack(3, 4), false, 'aún no se ha quedado atrás'); assert.equal(await e.pack(3, 3), true); assert.deepEqual(await block(idb), [4, []]); await same(); await e.undo(); await e.undo(); assert.deepEqual(await block(idb), [4, [d, b]]); await same();
  await e.run(Array.from({ length: 1100 }, (_, i) => ({ do: 'create', entity: 'session', id: `n${1000 + i}`, fields: M }))); assert.deepEqual(await block(idb), [null, null], 'con tantos cambios ya no ahorra nada'); await same(); assert.equal(await e.pack(), true); assert.equal((await block(idb))[0], 1104); await same(); assert.equal(e.get(c).start, 1200);
  // Si un cambio falla a medias, tampoco queda apuntado en la copia.
  await assert.rejects(e.run([{ do: 'edit', id: c, changes: { start: 5 } }, { do: 'edit', id: 'no-existe', changes: { start: 5 } }])); assert.deepEqual((await block(idb))[1], []); e.close(); await assert.rejects(e.pack());
});
test('los datos de una versión anterior, sin copia en bloque, siguen ahí', async () => {
  const idb = new IDBFactory(), e = await open(idb), id = await add(e); e.close(); const old = new IDBFactory(), from = await openDb(idb, 'x', 2, () => {}), names = ['meta', 'recs', 'server', 'ops', 'queue'], rows = await from.tx(names, 'readonly', async (s) => Promise.all(names.map(async (n) => [await req(s[n].getAllKeys()), await req(s[n].getAll())]))); from.close();
  const v1 = await openDb(old, 'x', 1, (db) => { db.createObjectStore('meta'); db.createObjectStore('recs', { keyPath: 'id' }); db.createObjectStore('server', { keyPath: 'id' }); const ops = db.createObjectStore('ops', { keyPath: 'id' }); for (const k of ['group', 'entityId', 'stamp']) ops.createIndex(k, k); db.createObjectStore('queue', { keyPath: 'n', autoIncrement: true }); });
  await v1.tx(names, 'readwrite', async (s) => { names.forEach((n, i) => rows[i][1].forEach((v, k) => (n === 'meta' ? s[n].put(v, rows[i][0][k]) : s[n].put(v)))); });
  // La pestaña que sigue abierta con la versión anterior suelta la base.
  const f = await open(old); assert.equal(f.get(id).name, 'Empuje'); assert.equal(f.pending, 1); assert.equal(f.device, e.device); await assert.rejects(v1.tx(['recs'], 'readwrite', async () => {})); await f.run([{ do: 'edit', id, changes: { name: 'Nuevo' } }]); assert.equal(await f.pack(1), true); f.close(); assert.equal((await open(old)).get(id).name, 'Nuevo');
});
