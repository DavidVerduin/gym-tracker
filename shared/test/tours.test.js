import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fits, isOver, over, place, tourOf, TOURS } from '../src/tours.js';

const APP = fs.readFileSync(new URL('../../frontend/src/app/app.ts', import.meta.url), 'utf8');
const ROUTES = [...APP.matchAll(/\{ path: '([^']*)'/g)].map((m) => m[1]).filter((r) => r !== '**');

test('T39-C1 · toda pantalla tiene su tutorial, y ninguno es de una que no existe', () => {
  assert.ok(ROUTES.length >= 20, 'se han leído las rutas de la aplicación');
  for (const r of ROUTES) assert.ok(TOURS.some((t) => t.on.includes(r)), `«/${r}» no tiene tutorial`);
  for (const t of TOURS) for (const r of t.on) assert.ok(ROUTES.includes(r), `«${t.id}» es de «/${r}», que no existe`);
  assert.equal(new Set(TOURS.map((t) => t.id)).size, TOURS.length, 'cada uno con su nombre');
});

test('T39-C1 · los textos son cortos: se leen de un vistazo', () => {
  for (const t of TOURS) {
    assert.match(t.id, /^[a-z-]+$/); assert.ok(t.steps.length >= 1 && t.steps.length <= 4, `«${t.id}» tiene ${t.steps.length} pasos`); assert.equal(new Set(t.steps.map((s) => s.title)).size, t.steps.length);
    for (const s of t.steps) { assert.ok(s.at && s.title && s.title.length <= 30, s.title); assert.ok(s.text.length >= 20 && s.text.length <= 120, `${s.title}: ${s.text.length}`); assert.match(s.text, /\.$/); }
  }
});

test('T39-C1 · una dirección es de una sola ruta', () => {
  for (const [path, route, yes] of [['', '', true], ['preparar', 'preparar', true], ['preparar/abc', 'preparar/:id', true], ['preparar', 'preparar/:id', false], ['preparar/', 'preparar/:id', false], ['preparar/a/b', 'preparar/:id', false], ['progreso/abc', 'preparar/:id', false], ['', 'preparar', false]]) assert.equal(fits(path, route), yes, `${path} · ${route}`);
});

test('T39-C1 · sale el de lo que se está viendo, y lo que se abre encima va antes', () => {
  const see = (...at) => (x) => at.includes(x), when = (id) => TOURS.find((t) => t.id === id).when;
  assert.equal(tourOf('', see(when('sesion'))).id, 'sesion'); assert.equal(tourOf('', see(when('inicio'))).id, 'inicio');
  for (const id of ['ficha', 'anadir']) assert.equal(tourOf('', see(when('sesion'), when(id))).id, id);
  assert.equal(tourOf('ajustes', see()).id, 'ajustes'); assert.equal(tourOf('', see()), null, 'aún no hay nada que enseñar'); assert.equal(tourOf('no-existe', () => true), null);
});

test('T39-C1 · los que han salido se recuerdan, y «*» los quita todos', () => {
  let kept = null; assert.equal(isOver(kept, 'inicio'), false);
  kept = over(kept, 'inicio'); kept = over(kept, 'progreso'); assert.equal(kept, 'inicio progreso'); assert.equal(over(kept, 'inicio'), kept, 'no se repite');
  assert.ok(isOver(kept, 'progreso')); assert.equal(isOver(kept, 'ini'), false, 'el nombre entero'); assert.equal(isOver('', 'inicio'), false);
  for (const t of TOURS) assert.ok(isOver('*', t.id)); assert.equal(over('*', 'inicio'), '*');
});

test('T39-C3 · el texto no tapa lo que señala: debajo, encima o a un lado', () => {
  const view = { left: 12, top: 12, right: 378, bottom: 832 }, tip = { width: 340, height: 180 }, box = (left, top, right, bottom) => ({ left, top, right, bottom });
  assert.deepEqual(place(box(20, 100, 370, 160), tip, view), { left: 25, top: 172 }); assert.deepEqual(place(box(20, 700, 370, 800), tip, view), { left: 25, top: 508 });
  // Pegado a un borde, el texto no se sale.
  assert.equal(place(box(300, 100, 370, 160), tip, view).left, 38); assert.equal(place(box(14, 100, 50, 160), tip, view).left, 12);
  // En el ordenador, algo tan alto como la pantalla: a un lado.
  const wide = { left: 12, top: 12, right: 1268, bottom: 788 }; assert.deepEqual(place(box(20, 20, 600, 780), tip, wide), { left: 612, top: 310 }); assert.deepEqual(place(box(700, 20, 1260, 780), tip, wide), { left: 348, top: 310 });
  // Si no cabe en ningún sitio, donde menos tape y siempre a la vista.
  assert.equal(place(box(12, 60, 378, 700), tip, view).top, 652); assert.equal(place(box(12, 140, 378, 800), tip, view).top, 12);
});
