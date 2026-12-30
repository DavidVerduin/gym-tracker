import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { SCHEMA } from '../../shared/src/schema.js';
import { OLDEST, PROTOCOL } from '../../shared/src/version.js';
import { device, start } from './helpers.js';

const DIR = new URL('./envios/', import.meta.url), recorded = fs.readdirSync(DIR).map((f) => JSON.parse(fs.readFileSync(new URL(f, DIR), 'utf8')));
/** Todo lo que se contestaba entonces sigue estando igual. Puede haber más: lo que no conoce, un dispositivo antiguo no lo mira. */
function same(old, now, at) {
  if (Array.isArray(old)) { assert.equal(now?.length, old.length, at); old.forEach((x, i) => same(x, now[i], `${at}[${i}]`)); }
  else if (old && typeof old === 'object') { for (const k of Object.keys(old)) if (k !== 'now') same(old[k], now?.[k], `${at}.${k}`); }
  else assert.equal(now, old, at);
}

test('T12-C4 · una APK antigua sincroniza con el servidor de ahora y entiende lo que le contesta', async (t) => {
  const live = recorded.filter((r) => r.protocol >= OLDEST); assert.ok(live.length, 'falta la grabación de una APK que aún valga'); for (const r of live) {
    const s = await start(t), c = await s.enter();
    for (const [i, { body, reply }] of r.steps.entries()) { const now = await c.post('/api/sync', { ...body, user: c.user.id }), at = `apk-${r.version}, envío ${i + 1}`; assert.equal(now.status, 200, `${at}: ${now.body?.error}`); same(reply, now.body, at); }
    assert.deepEqual(s.db.all('SELECT id, body FROM records ORDER BY id').map((x) => [x.id, JSON.parse(x.body)]), r.records, `apk-${r.version}: lo guardado`);
  }
});

test('T12-C4 · si ya no se entienden, pide actualizar sin guardar nada a medias, y tras actualizar llega lo pendiente', async (t) => {
  const strict = await start(t, {}, { oldest: PROTOCOL + 1 }), c = await strict.enter(), idb = new IDBFactory();
  for (const r of recorded) { const now = await c.post('/api/sync', { ...r.steps[0].body, user: c.user.id }); assert.equal(now.status, 426); assert.equal(now.body.code, 'update'); }
  assert.equal(strict.db.get('SELECT count(*) n FROM records').n, 0);
  const old = await device(c, { idb }); await old.add(); await assert.rejects(old.sync(), { status: 426 }); assert.equal(old.engine.pending, 1); old.engine.close();
  const s = await start(t), updated = await device(await s.enter(), { idb }); assert.equal(updated.engine.pending, 1); await updated.sync(); assert.equal(updated.engine.pending, 0); assert.equal(s.db.get('SELECT count(*) n FROM records').n, 1);
});

test('T28-C7 · si la app es más nueva que el servidor, espera sin enviar ni perder nada, y al actualizarse el servidor llega todo', async (t) => {
  const idb = new IDBFactory(), old = await start(t, {}, { protocol: 0, oldest: 0 }), a = await device(await old.enter(), { idb }); await a.add(); await a.add({ name: 'Tirón' }); await assert.rejects(a.sync(), { status: 412, message: /se conserva/ });
  assert.deepEqual([a.engine.pending, a.engine.rejected, old.db.get('SELECT count(*) n FROM records').n], [2, 0, 0]); a.engine.close();
  const s = await start(t), b = await device(await s.enter(), { idb }); assert.equal(b.engine.pending, 2); await b.sync(); assert.deepEqual([b.engine.pending, b.engine.rejected, s.db.get('SELECT count(*) n FROM records').n], [0, 0, 2]);
});

test('T28-C7 · las APK de antes del cardio, a este servidor, reciben el aviso de actualizar', async (t) => {
  const s = await start(t), c = await s.enter(), old = recorded.filter((r) => r.protocol < OLDEST); assert.ok(old.length); for (const r of old) { const now = await c.post('/api/sync', { ...r.steps[0].body, user: c.user.id }); assert.deepEqual([now.status, now.body.code], [426, 'update'], `apk-${r.version}`); }
  assert.equal(s.db.get('SELECT count(*) n FROM records').n, 0);
});

test('hay un envío grabado con cada dato que existe: si cambia lo que se envía, graba otro con test/grabar.js', () => {
  const sent = {}; for (const r of recorded) for (const { body } of r.steps) for (const g of body.groups) for (const op of g.ops) Object.assign((sent[op.entity] ??= {}), op.after);
  for (const [entity, { fields }] of Object.entries(SCHEMA)) for (const f of Object.keys(fields)) assert.ok(f in (sent[entity] ?? {}), `${entity}.${f} no está en ninguna grabación`);
});

test('dice qué versión de la APK es la última, también sin entrar', async (t) => {
  const s = await start(t, { APK_CODE: '31' }), none = await start(t); assert.deepEqual((await s.client().get('/api/version')).body, { protocol: PROTOCOL, oldest: OLDEST, apk: 31 }); assert.equal((await none.client().get('/api/version')).body.apk, null);
});
