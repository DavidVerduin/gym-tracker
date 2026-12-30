import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, helper, home, installed, kill, open, photo, reset, screen, sh, sleep, stop, until, upgrade } from './movil.mjs';
import { inApp } from './tiempo.mjs';

// El móvil de pruebas tiene las animaciones quitadas, y con eso la de inicio no sale.
const moving = (on) => sh(`settings put global animator_duration_scale ${on ? 1 : 0}`);
before(() => { helper(); moving(true); }); after(() => moving(false));

/** Cómo ha acabado la animación en esta apertura: lo apunta ella misma (`public/inicio.js`). «no» es que no ha salido. */
const how = (app) => until('la animación ha terminado', async () => { const h = await app.eval('document.getElementById("inicio") ? "" : sessionStorage.getItem("gym.inicio")'); return h !== 'empezada' && h; });
const PLAYED = ['entera', 'tarde']; // «tarde»: en un móvil emulado puede no dar tiempo a todos los fotogramas

test('T23-C5 · la animación sale al abrir de cero, no al volver de otra aplicación ni si Android la había cerrado', async () => {
  reset(); let app = await open(); assert.ok(PLAYED.includes(await how(app)), 'recién instalada'); await app.see('¿Qué toca hoy?'); await app.eval('window.same = true');
  app.close(); sh('am start -W -a android.settings.SETTINGS'); await sleep(1500); app = await open(); assert.equal(await app.eval('window.same === true && !document.getElementById("inicio")'), true, 'al volver sigue donde estaba'); app.close();
  sh('am start -W -a android.settings.SETTINGS'); await sleep(2000); await kill(); app = await open(); assert.equal(await app.eval('OgagymStart.fresh()'), false); assert.equal(await how(app), 'no', 'cerrada por el sistema'); await app.see('¿Qué toca hoy?'); app.close();
  stop(); app = await open(); assert.ok(PLAYED.includes(await how(app)), 'cerrada por el usuario'); app.close();
  moving(false); stop(); app = await open(); assert.equal(await how(app), 'no', 'con las animaciones quitadas en el móvil'); app.close(); moving(true);
});

test('T23-C2 · un toque con el dedo en plena animación pone en marcha el cronómetro y la quita', async () => {
  reset(); sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); const app = await open(); await how(app);
  // Parada con la mancuerna cerrada, y sin el tope que la quitaría: así el toque siempre llega con ella delante.
  await app.send('Page.enable'); await app.send('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.host === 'localhost') { sessionStorage.removeItem('gym.inicio'); const s = new CSSStyleSheet(), later = window.setTimeout; s.replaceSync('#inicio,#inicio *{animation-play-state:paused!important}'); document.adoptedStyleSheets = [s]; window.setTimeout = (f, ...a) => (f?.name === 'go' ? 0 : later(f, ...a)); }` });
  await app.send('Page.reload'); const at = await until('carga con la animación delante', () => app.eval(`(() => { const b = [...document.querySelectorAll('ui-clock button')].find((b) => b.innerText.trim() === 'Iniciar')?.getBoundingClientRect(); return document.getElementById('inicio') && b && { x: Math.round((b.x + b.width / 2) * devicePixelRatio), y: Math.round((b.y + b.height / 2) * devicePixelRatio) }; })()`));
  await sleep(1000); photo('50-inicio'); assert.equal(await app.eval('sessionStorage.getItem("gym.inicio")'), 'empezada'); sh(`input tap ${at.x} ${at.y}`); assert.equal(await how(app), 'apartada'); await app.see('Pausa'); await until('el cronómetro corre', async () => (await inApp(app)) > 0); app.close();
});

test('T23-C8 · en el móvil se llama Ogagym, y se actualiza sin perder lo que había', async () => {
  reset(1); let app = await open(); await how(app); await app.tap('Empezar una sesión vacía'); await app.see('Terminar sesión'); app.close(); await home();
  upgrade(2); assert.equal(installed(), 2); app = await open(); await app.see('Terminar sesión'); app.close();
  sh(`am start -W -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:${APP}`); const seen = await until('se ve su ficha en Ajustes', () => { const l = screen().map((n) => n.text); return l.includes('Ogagym') && l; }); assert.ok(!seen.some((t) => /gym ?tracker/i.test(t))); await home();
});
