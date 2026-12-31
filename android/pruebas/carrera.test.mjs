import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fakeGps, fix, grant, place_, pressure, realGps, usingGps, walk } from './gps.mjs';
import { APP, helper, home, kill, open, photo, reset, screen, sh, shade, sleep, touch, unlock, until } from './movil.mjs';

before(() => { helper(); place_(true); fakeGps(); });
after(async () => { place_(true); realGps(); await shade(false); await unlock(); });

const fresh = async () => { await unlock(); await shade(false); reset(); sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); grant(); const app = await open(); pressure(660); fix(0); return app; };
/** Elige «Montar en bici», que deja ir deprisa: los kilómetros se hacen antes. */
const ride = async (app) => { await app.tap('Salir a correr'); await app.see('Apuntarlo a mano'); await app.eval(`(() => { const s = document.querySelector('run-panel select'); s.value = 'c-bicycling'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`); await until('es la bici', () => app.eval(`document.querySelector('run-panel select').selectedOptions[0].text === 'Montar en bici'`)); await until('el GPS está listo', async () => { fix(0); await sleep(900); return /GPS listo/.test(await app.text()); }); await app.tap('Empezar'); await app.see('Pausar'); };
const asleep = () => /mWakefulness=(Asleep|Dozing)/.test(sh('dumpsys power'));
const dark = async () => { sh('input keyevent KEYCODE_SLEEP'); await until('la pantalla está apagada', asleep); };
/** Los kilómetros que enseña la pantalla. Van unos siete segundos por detrás: es lo que se espera para corregir cada punto del GPS. */
const km = (app) => app.eval(`parseFloat(document.querySelector('run-panel .big dd')?.textContent.replace(',', '.'))`);
/** Cuántas veces ha hecho vibrar la aplicación, según Android. */
const buzzes = () => new Set((sh('dumpsys vibrator_manager').match(new RegExp(`^.*\\d\\d:\\d\\d:\\d\\d\\.\\d+.*${APP}.*$`, 'gm')) ?? []).map((l) => /\d\d:\d\d:\d\d\.\d+/.exec(l)[0])).size;

test('T35-C2 · la ruta se pausa y se sigue desde la notificación, y la pantalla lo enseña', async () => {
  const app = await fresh(); await ride(app); await walk({ v: 8, secs: 12 }); photo('61-corriendo'); await shade(true); await touch('Pausa'); await until('en pausa', () => screen().some((n) => /· en pausa$/.test(n.text))); await shade(false); await app.see('Terminar'); const at = await km(app);
  await walk({ v: 8, secs: 5, from: 400 }); assert.equal(await km(app), at, 'en pausa no suma'); await shade(true); await touch('Seguir'); await shade(false); await app.see('Pausar'); assert.ok(!/Terminar/.test(await app.text())); await app.tap('Pausar'); await sleep(900); await app.tap('Terminar'); await until('la ruta terminada', () => app.eval(`location.pathname.startsWith('/ruta/')`)); assert.equal(usingGps(), false); app.close();
});

test('T35-C5 · en cada kilómetro el móvil vibra una vez, también con la pantalla apagada', async () => {
  const app = await fresh(); await ride(app); await dark(); const before = buzzes(); await walk({ v: 32, secs: 104 }); assert.ok(asleep(), 'sigue apagada'); await sleep(1500); assert.equal(buzzes() - before, 3); await unlock(); await until('la pantalla se pone al día', async () => (await km(app)) >= 3); photo('62-tres-kilometros'); app.close();
});

test('T35-C7 · si Android cierra la aplicación a mitad, al abrirla se vuelve a la ruta donde iba', async () => {
  let app = await fresh(); await ride(app); await walk({ v: 10, secs: 25 }); const was = await km(app); assert.ok(was > 0.1, `${was} km`); app.close(); await home(); await kill(); app = await open(); await app.see('Pausar'); await until('la ruta sigue ahí', async () => (await km(app)) >= was); await walk({ v: 10, secs: 12, from: 260 }); assert.ok(await km(app) > was + 0.05); app.close();
});

test('T35-C11 · con la pantalla apagada el mapa no se dibuja ni descarga nada', async () => {
  const app = await fresh(); await ride(app); await walk({ v: 10, secs: 8 });
  // Se cuentan los dibujos que pide la página y todo lo que descarga.
  await app.eval(`(() => { window.drawn = 0; const f = (g) => g.drawArrays && (() => { for (const k of ['drawArrays', 'drawElements']) { const was = g[k]; g[k] = function (...a) { window.drawn++; return was.apply(this, a); }; } })(); f(WebGL2RenderingContext.prototype); const get = window.fetch; window.asked = 0; window.fetch = (...a) => { window.asked++; return get(...a); }; })()`);
  const counts = () => app.eval('[window.drawn, window.asked]'); await walk({ v: 10, secs: 5, from: 90 }); const [lit] = await counts(); assert.ok(lit > 0, 'encendida sí dibuja');
  const was = await km(app); await dark(); await sleep(2500); const off = await counts(); await walk({ v: 10, secs: 20, from: 150 }); assert.ok(asleep()); assert.deepEqual(await counts(), off); await unlock(); await until('al encenderla se pone al día', async () => (await km(app)) > was + 0.1); assert.ok((await counts())[0] > off[0], 'y vuelve a dibujar'); app.close();
});
