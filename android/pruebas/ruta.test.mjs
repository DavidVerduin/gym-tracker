import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { feed, readLine, summary, tracker } from '../../shared/src/route.js';
import { fakeGps, fix, grant, place_, pressure, realGps, usingGps, walk } from './gps.mjs';
import { APP, helper, home, kill, open, photo, reset, screen, sh, shade, sleep, touch, unlock, until } from './movil.mjs';
import { inNotice } from './tiempo.mjs';

before(() => { helper(); place_(true); fakeGps(); });
after(async () => { place_(true); realGps(); await shade(false); await unlock(); });

/** Una orden a la parte de Android que graba, sin pasar por las pantallas. */
const route = (app, method, o = {}) => app.eval(`Capacitor.nativePromise('Route', '${method}', ${JSON.stringify(o)})`);
const fresh = async () => { await shade(false); reset(); sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); grant(); const app = await open(); pressure(660); fix(0); return app; };
/** Empieza como en la calle: con el GPS ya localizado, para que no falten los primeros metros. */
const begin = async (app, id, kind) => { await route(app, 'watch', { on: true }); await until('el GPS sabe dónde está', async () => { fix(0); await sleep(1000); return (await route(app, 'get')).place; }); await route(app, 'start', { id, kind }); await until('está grabando', async () => (await route(app, 'get')).recording); };
/** Las mismas cuentas que hará la interfaz con lo que ha guardado Android. */
const count = (lines, kind = 'cycling', secs = 0) => { const t = tracker(kind), l = lines.split('\n'); for (const x of l) feed(t, x); return { ...summary(t.finish(secs)), points: l.map(readLine).filter((p) => p && p !== 'pause'), spots: t.spots }; };
const close = (a, b, part, what) => assert.ok(Math.abs(a - b) <= b * part, `${what}: ${a} en vez de ${b}`);
/** Los textos de la notificación. */
const notice = () => screen().filter((n) => n.from !== APP).map((n) => n.text);

test('T33-C1 · con la pantalla apagada, la ruta sale entera y con su distancia', async () => {
  const app = await fresh(); await begin(app, 'uno', 'cycling');
  sh('input keyevent KEYCODE_SLEEP'); await until('la pantalla está apagada', () => /mWakefulness=(Asleep|Dozing)/.test(sh('dumpsys power'))); app.close();
  const metres = await walk({ v: 8, secs: 70, alt: (s) => 660 + s / 20 }); assert.match(sh('dumpsys power'), /mWakefulness=(Asleep|Dozing)/, 'sigue apagada');
  sh('input keyevent KEYCODE_WAKEUP'); await sleep(800); const back = await open(), end = await route(back, 'finish'), r = count(end.lines, 'cycling', end.elapsed / 1000); back.close();
  close(r.dist, metres, 0.04, 'metros'); assert.ok(r.points.length >= 40, `${r.points.length} puntos`); const holes = r.points.slice(1).map((p, i) => p.t - r.points[i].t); assert.ok(Math.max(...holes) < 10, `un hueco de ${Math.max(...holes)} s`);
  assert.ok(r.points.at(-1).baro !== null, 'con barómetro'); close(r.up, metres / 20, 0.3, 'subida'); assert.ok(Math.abs(end.elapsed / 1000 - 72) < 12, `tiempo: ${end.elapsed}`);
});

test('T33-C2 · si Android cierra la aplicación a mitad, lo grabado sigue ahí y se puede seguir', async () => {
  let app = await fresh(); await begin(app, 'dos', 'cycling'); await walk({ v: 8, secs: 25 }); const before = (await route(app, 'read')).lines.split('\n').length; assert.ok(before > 15, `${before} líneas`);
  app.close(); await home(); await kill(); await walk({ v: 8, secs: 30, from: 200 });
  app = await open(); const s = await until('vuelve a grabar', async () => { const x = await route(app, 'get'); return x.recording ? x : null; }); assert.equal(s.id, 'dos'); assert.ok(s.count >= before, `${s.count} líneas de ${before}`);
  const metres = await walk({ v: 8, secs: 25, from: 448 }), end = await route(app, 'finish'), r = count(end.lines, 'cycling', end.elapsed / 1000); close(r.dist, metres, 0.06, 'metros'); assert.ok(r.points[0].t < 5);
  // Si Android no ha dejado seguir sin la aplicación, el trozo que falta queda marcado como hueco.
  const hole = Math.max(...r.points.slice(1).map((p, i) => p.t - r.points[i].t)); assert.equal(r.spots.some((x) => x.via === 'gap'), hole > 20, `hueco de ${hole} s`);
  // Terminada y sin recoger: sigue ahí tras otro cierre, hasta que la interfaz dice que ya la tiene.
  app.close(); await home(); await kill(); app = await open(); const kept = await route(app, 'read'); assert.equal(kept.lines, end.lines); assert.equal(kept.open, false); assert.equal(kept.recording, false);
  await route(app, 'clear'); const none = await route(app, 'read'); assert.equal(none.lines, ''); assert.equal(none.id ?? null, null); app.close();
});

test('T33-C3 · una sola notificación, con tiempo, distancia y ritmo, y se pausa y se sigue desde ella', async () => {
  const app = await fresh(); await begin(app, 'tres', 'outdoor'); await walk({ v: 4, secs: 40 }); await shade(true); const going = walk({ v: 4, secs: 14, from: 164 });
  let all = []; await until('tiempo, distancia y ritmo', () => { all = notice(); return all.some((t) => /^0,[12]\d km · (3:[45]\d|4:[0-2]\d) min\/km$/.test(t)) && all.some((t) => /^\d\d:\d\d$/.test(t)); }); photo('60-ruta'); assert.ok(!all.some((t) => /^Reiniciar$/i.test(t)), 'sin «Reiniciar»'); await going;
  assert.equal(new Set(sh(`dumpsys notification --noredact | grep "NotificationRecord(.*pkg=${APP} "`).match(/ key=\S+/g)).size, 1, 'una sola');
  await touch('Pausa'); await until('en pausa', () => notice().some((t) => /· en pausa$/.test(t))); const paused = await route(app, 'read'); assert.equal(paused.lines.split('\n').at(-1), 'x');
  await walk({ v: 4, secs: 6, from: 240 }); assert.equal((await route(app, 'read')).lines, paused.lines, 'en pausa no guarda nada');
  await touch('Seguir'); await walk({ v: 4, secs: 12, from: 300 }); const end = await route(app, 'finish'), r = count(end.lines, 'outdoor'); assert.equal(r.spots.filter((x) => x.via === 'cut').length, 2); assert.ok(r.dist < 300, `los metros de la pausa no cuentan: ${r.dist}`);
  await route(app, 'clear'); await shade(false); app.close();
});

test('T33-C4 · el permiso se pide solo al ir a grabar, y negado o aproximado no graba', async () => {
  const ask = async (app, ...answers) => { const p = route(app, 'allow'); for (const a of answers) await touch(a); return p; };
  const WHILE = /^(Mientras se usa la app|While using the app)$/i, NO = /^(No permitir|Don.t allow)$/i, ROUGH = /^(Aproximada|Approximate)$/i;
  await shade(false); reset(); let app = await open(); await sleep(1500); assert.ok(!screen().some((n) => WHILE.test(n.text)), 'al abrir no pregunta'); assert.equal((await route(app, 'get')).permission, 'prompt');
  await assert.rejects(route(app, 'start', { id: 'no', kind: 'outdoor' }), /ubicación/); assert.equal((await ask(app, NO)).permission, 'denied'); await assert.rejects(route(app, 'start', { id: 'no', kind: 'outdoor' })); app.close();
  reset(); app = await open(); assert.equal((await ask(app, ROUGH, WHILE)).permission, 'approx'); await assert.rejects(route(app, 'start', { id: 'no', kind: 'outdoor' })); app.close();
  reset(); app = await open(); assert.equal((await ask(app, WHILE)).permission, 'granted'); assert.equal((await route(app, 'start', { id: 'si', kind: 'outdoor' })).open, true); await route(app, 'clear'); app.close();
});

test('T33-C5 · con la ubicación apagada o sin señal lo dice, y empieza a sumar cuando llega', async () => {
  const app = await fresh(); place_(false);
  try {
    await until('ubicación apagada', async () => !(await route(app, 'get')).on); await route(app, 'start', { id: 'cinco', kind: 'cycling' }); await sleep(4000); const off = await route(app, 'read'); assert.equal(off.on, false); assert.equal(off.place ?? null, null); assert.equal(count(off.lines).dist, 0);
  } finally { place_(true); }
  await until('ubicación encendida', async () => (await route(app, 'get')).on); const metres = await walk({ v: 8, secs: 35 }), s = await route(app, 'get'); assert.ok(s.place && s.place.acc < 35, JSON.stringify(s)); const r = count((await route(app, 'finish')).lines);
  assert.ok(r.dist > metres * 0.75 && r.dist < metres * 1.05, `${r.dist} de ${metres}`); await route(app, 'clear'); app.close();
});

test('T33-C6 · fuera de una ruta no se usa el GPS', async () => {
  const app = await fresh(); assert.equal(usingGps(), false, 'al abrir'); await route(app, 'watch', { on: true }); await until('busca satélites', usingGps); await home(); await until('al salir deja de buscar', () => !usingGps());
  const again = await open(); await until('al volver sigue buscando', usingGps); await route(again, 'watch', { on: false }); await until('al dejar la pantalla de correr, no', () => !usingGps());
  await route(again, 'start', { id: 'seis', kind: 'outdoor' }); await until('grabando', usingGps); await home(); await sleep(1500); assert.equal(usingGps(), true, 'grabando y en segundo plano');
  await route(again, 'finish'); await until('al terminar', () => !usingGps()); assert.ok(!/isForeground=true/.test(sh(`dumpsys activity services ${APP}`)), 'no queda el servicio');
  const third = await open(); await route(third, 'start', { id: 'siete', kind: 'outdoor' }); await until('otra vez', usingGps); await route(third, 'clear'); await until('al descartar', () => !usingGps()); assert.ok(!/ogagym:ruta/.test(sh('dumpsys power | grep -A20 "Wake Locks"')), 'el procesador puede dormirse'); third.close(); again.close(); app.close();
});

test('T33-C7 · sin correr, el cronómetro y su notificación siguen igual', async () => {
  const app = await fresh(); await app.tap('Iniciar'); await app.see('Pausa'); await shade(true); assert.ok((await inNotice()).running); let all = []; await until('su texto de siempre', () => (all = notice()).includes('Cronómetro en marcha')).catch((e) => { throw new Error(`${e.message}: ${JSON.stringify(all)}`); }); for (const b of ['Pausa', 'Reiniciar']) assert.ok(all.some((t) => t.toLowerCase() === b.toLowerCase()), b); assert.ok(!all.some((t) => / km/.test(t)));
  assert.equal(usingGps(), false); assert.ok(!/RouteService/.test(sh(`dumpsys activity services ${APP}`)), 'sin servicio'); await shade(false); app.close();
});
