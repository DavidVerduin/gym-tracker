import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { airplane, installed, open, photo, reset, stop, until, upgrade } from './movil.mjs';

after(() => airplane(false));

test('T01-C2 · se instala y se abre sin conexión', async () => {
  reset(1); airplane(true);
  const app = await open();
  await until('la interfaz sabe que no hay red', async () => (await app.eval('navigator.onLine')) === false);
  await app.see('¿Qué toca hoy?'); assert.equal(await app.eval('Capacitor.isNativePlatform()'), true); photo('01-inicio');
  app.close(); airplane(false);
});

test('T01-C3 · una versión nueva se instala encima sin perder los datos', async () => {
  reset(1); assert.equal(installed(), 1);
  const save = `new Promise((ok, ko) => { localStorage.setItem('prueba', 'uno'); const r = indexedDB.open('prueba', 1); r.onupgradeneeded = () => r.result.createObjectStore('x'); r.onerror = ko;
    r.onsuccess = () => { const t = r.result.transaction('x', 'readwrite', { durability: 'strict' }); t.objectStore('x').put('dos', 1); t.oncomplete = () => ok(true); }; })`;
  const read = `new Promise((ok, ko) => { const r = indexedDB.open('prueba', 1); r.onerror = ko; r.onsuccess = () => { const g = r.result.transaction('x').objectStore('x').get(1); g.onsuccess = () => ok([localStorage.getItem('prueba'), g.result]); }; })`;
  let app = await open(); await app.eval(save); await new Promise((r) => setTimeout(r, 1500)); app.close(); stop();
  upgrade(2); assert.equal(installed(), 2);
  app = await open(); assert.deepEqual(await app.eval(read), ['uno', 'dos']); app.close();
});
