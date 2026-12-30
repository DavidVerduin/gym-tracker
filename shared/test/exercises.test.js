import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CARDIO, isCardio } from '../src/cardio.js';
import { CATALOG, fromOwn, GEAR, MEASURES, plain, search } from '../src/exercises.js';
import { isMuscleList, MUSCLES } from '../src/muscles.js';
import { ID, isCatalog } from '../src/schema.js';

const names = (/** @type {string} */ q, /** @type {string} */ m = '') => search(CATALOG, q, m).map((x) => x.name);

test('T06-C1 · cada ejercicio tiene nombre en español sin repetir, músculo principal y forma de medir', () => {
  assert.equal(CATALOG.length, 776); assert.equal(CATALOG.filter((x) => isCardio(x.measure)).length, 35); const seen = new Set(), ids = new Set();
  for (const x of CATALOG) {
    assert.ok(x.name.length >= 3 && x.name.length <= 60 && x.name === x.name.trim(), x.name); assert.ok(!seen.has(plain(x.name)), `repetido: ${x.name}`); seen.add(plain(x.name));
    assert.ok(ID.test(x.id) && isCatalog(x.id) && !ids.has(x.id), x.id); ids.add(x.id);
    assert.ok(x.muscles.length && isMuscleList(x.muscles.join()) && isMuscleList(x.secondary.join()), x.name); assert.ok(!x.secondary.some((m) => x.muscles.includes(m)), x.name);
    assert.ok(Object.hasOwn(GEAR, x.gear), `${x.name}: ${x.gear}`); assert.ok(Object.hasOwn(MEASURES, x.measure), x.name);
    // Palabras que delatarían un nombre sin traducir.
    assert.doesNotMatch(x.name, /\b(with|the|and|bench|dumbbell|barbell|cable|raise|row|squat|lunge|standing|seated|lying|one|arm|leg)\b/i);
  }
  for (const m of Object.keys(MUSCLES)) assert.ok(CATALOG.some((x) => x.muscles.includes(m)), `ninguno para ${m}`);
  assert.deepEqual(['Plancha', 'Dominadas', 'Sentadilla con barra'].map((n) => CATALOG.find((x) => x.name === n)?.measure), ['time', 'reps', 'weight']);
});
test('T06-C2 · se encuentra sin escribir tildes, por músculo o por material', () => {
  /** @type {[string, string][]} */
  const first = [['jalon', 'Jalón al pecho, agarre ancho'], ['JALÓN AL PECHO', 'Jalón al pecho, agarre ancho'], ['press banca', 'Press de banca con barra'], ['sentadillas', 'Sentadilla con barra'], ['dominada', 'Dominadas'], ['prensa', 'Prensa de piernas'], ['cuadriceps maquina', 'Prensa de piernas'], ['curl martillo', 'Curl martillo con mancuernas'], ['elevaciones laterales', 'Elevaciones laterales'], ['hip thrust', 'Hip thrust con barra'], ['press militar', 'Press militar']];
  for (const [q, name] of first) assert.equal(names(q)[0], name, q);
  for (const [q, m] of [['biceps', 'biceps'], ['gemelos', 'calves'], ['femoral', 'hamstrings'], ['pectoral', 'chest']]) assert.ok(search(CATALOG, q).slice(0, 5).every((x) => x.muscles.includes(m)), q);
  assert.ok(search(CATALOG, 'espalda polea').slice(0, 10).every((x) => x.gear === 'polea')); assert.ok(names('bench press').includes('Press de banca con barra')); assert.deepEqual(names('no existe esto'), []);
  assert.ok(search(CATALOG, '', 'chest').every((x) => x.muscles[0] === 'chest')); assert.equal(names('').length, 776); assert.ok(CATALOG.find((x) => x.name === names('')[0])?.common, 'sin buscar, primero los habituales');
});
test('el cardio se busca por su nombre, su tipo o «cardio», y no sale al buscar un músculo', () => {
  for (const [q, name] of [['cinta', 'Andar en cinta'], ['correr', 'Correr en cinta'], ['eliptica', 'Elíptica'], ['nadar', 'Nadar a crol'], ['comba', 'Comba'], ['bici', 'Bici estática'], ['maquina de remo', 'Máquina de remo'], ['treadmill', 'Correr en cinta']]) assert.ok(names(q).slice(0, 3).includes(name), `${q}: ${names(q).slice(0, 3)}`);
  assert.equal(names('cardio').length, 35); assert.equal(names('', 'cardio').length, 35); assert.ok(names('cardio natacion').every((n) => n.startsWith('Nadar'))); for (const m of Object.keys(MUSCLES)) assert.ok(!search(CATALOG, '', m).some((x) => isCardio(x.measure)), m); assert.ok(!search(CATALOG, 'cuadriceps').some((x) => isCardio(x.measure)));
  const kinds = new Set(CATALOG.map((x) => x.measure)); for (const k of Object.keys(CARDIO)) assert.ok(kinds.has(/** @type {any} */ (k)), `ninguno de ${k}`);
});
test('los propios salen primero, y los archivados no salen', () => {
  const own = fromOwn({ id: 'mio1', name: 'Press en la máquina roja', muscles: 'chest', secondary: '', measure: 'weight' }), old = fromOwn({ id: 'mio2', name: 'Press viejo', muscles: 'chest', gear: 'maquina', photo: 'foto1', measure: 'weight', archived: true });
  assert.deepEqual([own.gear, own.photo, old.photo], ['', null, 'foto1']); assert.equal(search([...CATALOG, own, old], 'press')[0], own); assert.ok(!search([own, old], 'press').includes(old));
});
