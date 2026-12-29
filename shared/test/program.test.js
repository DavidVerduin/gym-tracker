import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IDBFactory } from 'fake-indexeddb';
import { openEngine } from '../client/engine.js';
import { discardProgram, doneInWeek, templateFrom, upcoming } from '../src/program.js';
import { begin, cardsOf, log } from '../src/training.js';

const T = ['empuje', 'tiron', 'pierna'].map((id, order) => ({ id, name: id, order, program: 'ppl' })), DAY = 86_400_000, MON = new Date(2026, 5, 15, 18).getTime();
/** Una letra por sesión hecha; «-» es un día sin entrenar y «x», una sesión de fuera del grupo. */
const did = (/** @type {string} */ days) => [...days].flatMap((c, i) => (c === '-' ? [] : [{ id: `s${i}`, name: c, start: MON + i * DAY, end: MON + i * DAY + 1, template: T.find((t) => t.id[0] === c)?.id ?? null }]));
const next = (/** @type {string} */ days, n = 1) => upcoming(T, did(days), n).map((t) => t.id[0]).join('');

test('T14-C1 · al empezar propone la siguiente del grupo', () => {
  assert.equal(next(''), 'e'); assert.equal(next('e'), 't'); assert.equal(next('et'), 'p'); assert.equal(next('etp'), 'e'); assert.equal(next('etpetpe'), 't'); assert.equal(next('et', 5), 'petpe'); assert.deepEqual(upcoming([], did('e'), 3), []);
  assert.equal(upcoming(T, [{ ...did('e')[0], end: null }], 1)[0].id, 'empuje', 'la que está en marcha aún no cuenta'); assert.equal(upcoming(T, did('et').reverse(), 1)[0].id, 'pierna', 'da igual en qué orden lleguen');
});
test('T14-C2 · hacer otra distinta, o saltarse una semana, no descoloca el orden', () => {
  assert.equal(next('ep', 4), 'tetp', 'la que se saltó sigue pendiente'); assert.equal(next('p', 3), 'ete'); assert.equal(next('ee'), 't', 'repetir una no adelanta las demás'); assert.equal(next('exx'), 't', 'las de fuera no cuentan'); assert.equal(next('e--------------------t'), 'p'); assert.equal(next('eppt'), 'e');
  assert.equal(upcoming(T.slice(0, 2), did('et'), 1)[0].id, 'empuje', 'al quitar una, la vuelta se cierra sin ella'); assert.equal(upcoming([...T, { id: 'nueva', name: 'n', order: 3 }], did('etpetp'), 1)[0].id, 'nueva', 'una recién añadida es la que falta');
});
test('las hechas esta semana se cuentan desde el lunes', () => {
  assert.equal(doneInWeek(T, did('ex-t---p'), MON + 3 * DAY), 2); assert.equal(doneInWeek(T, did('ex-t---p'), MON + 7 * DAY), 1); assert.equal(doneInWeek(T, did('e'), MON - DAY), 0);
});
test('T14-C3 · borrar un grupo no borra las sesiones hechas con él', async () => {
  let now = 1000; const e = await openEngine({ name: 'x', idb: new IDBFactory(), now: () => ++now });
  await e.run([...begin({ id: 'vieja', name: 'Empuje', start: 5 }, [{ exercise: 'c-uno', plan: '60000:10:;60000:8:', rest: 90 }, { exercise: 'c-dos', plan: '::30' }])]);
  await e.run([{ do: 'create', entity: 'program', id: 'grupo', fields: { name: 'Mi grupo', order: 0, perWeek: 3 } }, ...templateFrom('tpl1', { name: 'Empuje', program: 'grupo', order: 0 }, cardsOf('vieja', e.all('item'), []))]); await e.run(templateFrom('suelta', { name: 'Otra', order: 1 }, []));
  assert.deepEqual(e.all('titem').sort((a, b) => a.order - b.order).map(({ id, ...x }) => x), [{ template: 'tpl1', exercise: 'c-uno', order: 0, plan: '60000:10:;60000:8:', rest: 90 }, { template: 'tpl1', exercise: 'c-dos', order: 1, plan: '::30' }]);
  await e.run(begin({ id: 'hecha', name: 'Empuje', start: 50, template: 'tpl1' }, e.all('titem'))); await e.run([...cardsOf('hecha', e.all('item'), []).flatMap((c) => log(c, c.rows, 60)), { do: 'edit', id: 'hecha', changes: { end: 90 } }]); assert.deepEqual(upcoming(e.all('template').filter((t) => t.program), e.all('session'), 1).map((t) => t.id), ['tpl1']);
  const history = () => JSON.stringify(['session', 'item', 'set'].map((x) => e.all(x))), before = history(); await e.run(discardProgram('grupo', e.all('template'), e.all('titem'))); assert.equal(history(), before); assert.equal(e.all('set').length, 3); assert.deepEqual([e.all('program'), e.all('titem'), e.all('template').map((t) => t.id)], [[], [], ['suelta']]);
  await e.undo(); assert.deepEqual([e.all('program').length, e.all('titem').length, e.all('template').length], [1, 2, 2]);
});
