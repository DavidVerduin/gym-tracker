/**
 * Graba lo que manda y lo que recibe un dispositivo, para comprobar que los servidores futuros se siguen entendiendo con él (T12-C4).
 * Hace falta una grabación nueva cuando cambia lo que se envía: `sync.versiones.test.js` lo avisa.
 * Uso, en `backend`: node test/grabar.js <número de versión> [carpeta con el código de esa versión]
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [code, root = '..'] = process.argv.slice(2);
const load = (f) => import(pathToFileURL(path.resolve(root, f)).href);
const { start, device } = await load('backend/test/helpers.js'), { PREFS_ID } = await load('shared/src/schema.js'), { PROTOCOL } = await load('shared/src/version.js');
const ends = [], s = await start({ after: (f) => ends.push(f) }), c = await s.enter(), steps = [], post = c.post;
c.post = async (url, body) => { const r = await post(url, body); steps.push({ body, reply: r.body }); return r; };
const T = Date.now() - 3_600_000, one = (entity, id, fields) => ({ do: 'create', entity, id, fields }), a = await device(c, { label: 'Grabación' }), e = a.engine;
await e.run([one('exercise', 'propio-1', { name: 'Remo en casa', muscles: 'lats', secondary: 'biceps', gear: 'goma', measure: 'weight', photo: null, archived: false }), one('program', 'grupo-1', { name: 'Empuje y tirón', order: 0, perWeek: 3 })]);
await e.run([one('template', 'plantilla-1', { name: 'Empuje', program: 'grupo-1', order: 0 }), one('titem', 'previsto-1', { template: 'plantilla-1', exercise: 'c-pullups', order: 0, rest: 90, plan: ':10:;:8:' })]);
await e.run([one('session', 'sesion-1', { name: 'Empuje', start: T, end: null, template: 'plantilla-1', note: '' }), one('item', 'hecho-1', { session: 'sesion-1', exercise: 'propio-1', order: 0, rest: null, plan: '60000:10:;60000:10:' }), one('item', 'hecho-2', { session: 'sesion-1', exercise: 'c-plank', order: 1, rest: null, plan: '::45' })]);
await a.sync();
await e.run([one('set', 'serie-1', { item: 'hecho-1', slot: 0, at: T + 60_000, weight: 60_000, reps: 10, secs: null })]); await e.run([one('set', 'serie-2', { item: 'hecho-1', slot: 1, at: T + 120_000, weight: 62_500, reps: 8, secs: null })]);
await e.run([one('set', 'serie-3', { item: 'hecho-2', slot: 0, at: T + 180_000, weight: null, reps: null, secs: 45 })]); await e.run([{ do: 'delete', id: 'serie-2' }]); await e.run([{ do: 'restore', id: 'serie-2' }]);
await e.undoGroup((await e.run([{ do: 'edit', id: 'serie-1', changes: { reps: 9 } }])).group); await e.run([{ do: 'edit', id: 'sesion-1', changes: { end: T + 240_000 } }]);
await e.run([one('exercise', 'propio-2', { name: 'Cinta de casa', muscles: 'quadriceps', secondary: '', gear: 'maquina', measure: 'treadmill', photo: null, archived: false }), one('titem', 'previsto-2', { template: 'plantilla-1', exercise: 'propio-2', order: 1, rest: null, plan: 'd5000' }), one('item', 'hecho-3', { session: 'sesion-1', exercise: 'propio-2', order: 2, rest: null, plan: 't450v10000+t150v12000;t450v10000+t150v12000' })]);
await e.run([one('set', 'vuelta-1', { item: 'hecho-3', slot: 0, at: T + 200_000, legs: 't450v10000i10+t150v12000' })]); await e.run([one('goal', 'meta-2', { type: 'cardio', count: 150, from: T }), one('goal', 'meta-3', { type: 'mark', exercise: 'propio-2', dist: 5000, secs: 1500, from: T })]);
await e.run([one('goal', 'meta-1', { type: 'mark', exercise: 'propio-1', weight: 70_000, reps: 5, secs: null, muscle: null, count: null, from: T, due: '2027-03-01', closed: null })]);
await e.run([{ do: 'set', entity: 'prefs', id: PREFS_ID, fields: { theme: 'coral', awake: true, program: 'grupo-1', watch: 'chest,lats', target: 10 } }]); await a.sync(); await a.sync();
const records = s.db.all('SELECT id, body FROM records ORDER BY id').map((r) => [r.id, JSON.parse(r.body)]);
fs.mkdirSync('test/envios', { recursive: true }); fs.writeFileSync(`test/envios/${code}.json`, `${JSON.stringify({ version: Number(code), protocol: PROTOCOL, steps, records })}\n`);
console.log(`${steps.length} envíos, ${records.length} datos, sin aceptar: ${e.rejected}`); for (const f of ends) await f(); process.exit(e.rejected ? 1 : 0);
