import test from 'node:test';
import assert from 'node:assert/strict';
import { stampOf } from '../src/hlc.js';
import { applyOp, createOp, deleteOp, editOp, invert, isAlive, restamp, restoreOp, timeOf, validateOp, view } from '../src/ops.js';

let n = 0;
const at = (ms, d = 'aaaaaa') => ({ id: `op-${++n}`, group: `g-${n}`, stamp: stampOf(ms, 0, d) });
const A = 'aaaaaa', B = 'bbbbbb', base = { start: 1200, name: 'Empuje', template: 'tmpl' };
const fresh = () => applyOp(null, createOp('session', 'm-01', base, at(1)));

test('crear, editar, borrar y restaurar', () => {
  let r = fresh(); assert.deepEqual(view(r), { id: 'm-01', ...base });
  r = applyOp(r, editOp(r, { start: 1500, name: base.name }, at(2))); assert.equal(view(r).start, 1500);
  r = applyOp(r, deleteOp(r, at(3))); assert.equal(view(r), null); assert.equal(isAlive(r), false);
  r = applyOp(r, restoreOp(r, at(4))); assert.equal(view(r).start, 1500);
  assert.equal(view(null), null); assert.equal(view(undefined), null);
});
test('una edición solo recoge lo que cambia', () => {
  const r = fresh(), op = editOp(r, { start: 1500, name: base.name, note: 'pan' }, at(2));
  assert.deepEqual(op.before, { start: 1200, note: null }); assert.deepEqual(op.after, { start: 1500, note: 'pan' }); assert.deepEqual(op.base, { start: r.stamps.start });
  assert.equal(editOp(r, { start: 1200 }, at(2)), null);
});
test('no modifica lo que recibe', () => {
  const r = Object.freeze(fresh()); for (const v of Object.values(r)) if (v && typeof v === 'object') Object.freeze(v);
  applyOp(r, editOp(r, { start: 3 }, at(2))); applyOp(r, deleteOp(r, at(3))); assert.equal(view(r).start, 1200);
});
test('la inversa de cada operación deja el dato como estaba', () => {
  const r = fresh();
  for (const op of [editOp(r, { start: 1, note: 'x' }, at(2)), deleteOp(r, at(2))]) {
    const s = applyOp(r, op), u = invert(op, s, at(3)); assert.deepEqual(u.clash, []); assert.equal(u.op.undoes, op.id);
    const back = applyOp(s, u.op); assert.deepEqual({ ...view(back), note: undefined }, { ...view(r), note: undefined }); assert.equal(view(back).note ?? null, null);
    const redo = invert(u.op, back, at(4)); assert.deepEqual(view(applyOp(back, redo.op)), view(s), 'rehacer');
  }
  const c = createOp('session', 'm-02', base, at(1)), s = applyOp(null, c), u = invert(c, s, at(2)); assert.equal(u.op.kind, 'delete'); assert.equal(view(applyOp(s, u.op)), null);
});
test('deshacer lo que ya no está no hace nada', () => {
  const r = fresh(), e = editOp(r, { start: 5 }, at(2)), d = deleteOp(applyOp(r, e), at(3)), gone = applyOp(applyOp(r, e), d);
  assert.equal(invert(e, gone, at(4)).op, null); assert.equal(invert(d, applyOp(gone, restoreOp(gone, at(4))), at(5)).op, null);
  assert.equal(invert(createOp('session', 'm-01', base, at(1)), gone, at(4)).op, null);
});
test('avisa si alguien cambió el campo después, y solo entonces', () => {
  const r = fresh(), e = editOp(r, { start: 5, note: 'a' }, at(2)), s = applyOp(r, e), later = applyOp(s, editOp(s, { start: 9 }, at(3, B)));
  const u = invert(e, later, at(4)); assert.deepEqual(u.clash, [{ field: 'start', current: 9, target: 1200 }]); assert.deepEqual(u.op.before, { start: 9, note: 'a' });
  const same = applyOp(s, { ...editOp(s, { start: 9 }, at(3, B)), after: { start: 5 } }); assert.deepEqual(invert(e, same, at(4)).clash, []);
  const already = applyOp(s, editOp(s, { start: 1200 }, at(3, B))); assert.deepEqual(invert(e, already, at(4)).clash, []); assert.deepEqual(invert(e, already, at(4)).op.after, { note: null });
});
test('cambios a la vez: campos distintos se combinan; en el mismo gana el más reciente', () => {
  const r = fresh(), a = editOp(r, { start: 1 }, at(5, A)), b = editOp(r, { start: 2, note: 'b' }, at(4, B));
  const x = applyOp(applyOp(r, a), b), y = applyOp(applyOp(r, b), a); assert.deepEqual(x, y); assert.deepEqual([view(x).start, view(x).note], [1, 'b']);
});
test('borrar y editar a la vez conserva el dato, llegue quien llegue antes', () => {
  const r = fresh();
  for (const [te, td] of [[5, 4], [4, 5]]) {
    const e = editOp(r, { start: 9 }, at(te, B)), d = deleteOp(r, at(td, A));
    const x = applyOp(applyOp(r, e), d), y = applyOp(applyOp(r, d), e); assert.deepEqual(x, y); assert.equal(view(x).start, 9);
        assert.equal(view(applyOp(x, deleteOp(x, at(9, A)))), null, 'borrarlo sabiéndolo sí lo borra');
  }
});
test('una edición que llega antes que la creación espera sin mostrarse', () => {
  const r = fresh(), e = editOp(r, { start: 9 }, at(3)), early = applyOp(null, e); assert.equal(view(early), null);
  assert.equal(view(applyOp(early, createOp('session', 'm-01', base, at(1)))).start, 9);
});
test('rehacer marcas conserva orden y referencias', () => {
  const r = fresh(), a = editOp(r, { start: 1 }, at(900)), s = applyOp(r, a), b = editOp(s, { start: 2 }, at(901)), d = deleteOp(applyOp(s, b), at(902)); let i = 10;
  const [x, y, z] = restamp([a, b, d], () => stampOf(i++, 0, A)); assert.equal(x.base.start, r.stamps.start); assert.equal(y.base.start, x.stamp); assert.deepEqual(z.seen, { [A]: y.stamp }); assert.ok(!('seen' in x)); assert.equal(timeOf(z), 12);
});

test('validación de lo que llega de fuera', () => {
  const r = fresh(), c = createOp('session', 'm-01', base, at(1)), e = editOp(r, { start: 5, note: 'x' }, at(2)), d = deleteOp(r, at(3)), u = restoreOp(r, at(4));
  for (const ok of [c, e, d, u, { ...e, undoes: 'op-1' }, editOp({ ...r, fields: { ...r.fields, note: 'x' } }, { note: null, template: null }, at(3))]) assert.equal(validateOp(ok), null, JSON.stringify(ok));
  const bad = [
    [null, /no válida/], [[], /no válida/], ['x', /no válida/], [{ ...c, v: 2 }, /Versión/], [{ ...c, id: 'a b c d' }, /^id/], [{ ...c, id: 5 }, /^id/], [{ ...c, group: '' }, /^group/], [{ ...c, entityId: 'x'.repeat(65) }, /^entityId/],
    [{ ...c, undoes: undefined }, /undoes/], [{ ...c, undoes: '!' }, /undoes/], [{ ...c, stamp: 'ayer' }, /Marca/], [{ ...c, entity: 'usuario' }, /desconocido/], [{ ...c, entity: 'toString' }, /desconocido/], [{ ...c, after: null }, /Faltan los valores/], [{ ...c, before: [] }, /Faltan los valores/],
    [{ ...c, base: { otro: c.stamp } }, /base/], [{ ...c, base: { start: 'x' } }, /base/], [{ ...c, base: null }, /base/], [{ ...d, seen: { a: 1 } }, /seen/], [{ ...d, seen: Object.fromEntries(Array.from({ length: 201 }, (_, i) => [i, c.stamp])) }, /seen/], [{ ...d, seen: undefined }, /Falta seen/],
    [{ ...c, after: { ...base, admin: true } }, /admin/], [{ ...c, after: { ...base, start: 12.5 } }, /start/], [{ ...c, after: { ...base, note: null } }, /note/], [{ ...c, after: { name: 'x' } }, /obligatorios/],
    [{ ...e, after: {}, before: {} }, /no coinciden/], [{ ...e, before: {} }, /no coinciden/], [{ ...e, before: { start: 1, name: 'Otro' } }, /no coinciden/], [{ ...e, before: { start: 'x', note: null } }, /anterior/], [{ ...e, after: { start: null, note: 'x' } }, /start/],
    [{ ...d, after: { start: 1 } }, /Sobran/], [{ ...u, after: { start: 1 } }, /Sobran/], [{ ...c, kind: 'explota' }, /operación desconocido/],
  ];
  for (const [op, re] of bad) assert.match(validateOp(op) ?? 'ACEPTADA', re, JSON.stringify(op)?.slice(0, 150));
});
test('huecos que encontró la prueba de mutación', () => {
  const r = fresh(), e = editOp(r, { start: 5, note: 'x' }, at(2));
  assert.match(validateOp({ ...e, after: { start: 5, note: 7 } }), /note/, 'un campo opcional también se valida al editar');
  assert.equal(validateOp({ ...deleteOp(r, at(3)), seen: Object.fromEntries(Array.from({ length: 200 }, (_, i) => [i, r.stamps.start])) }), null);
  const kept = applyOp(r, { ...restoreOp(r, at(3)) }); assert.equal(kept.del.value, false); assert.deepEqual(kept.del.seen, {});
  assert.equal(applyOp(r, e).del.stamp, r.del.stamp, 'editar no toca el borrado');
  assert.equal(isAlive({ ...r, del: null }), true); assert.equal(isAlive(null), false);
  const moved = applyOp(applyOp(r, e), editOp(applyOp(r, e), { start: 9 }, at(4, B))); assert.deepEqual(invert(e, moved, at(5)).clash.map((c) => c.field), ['start']);
});
