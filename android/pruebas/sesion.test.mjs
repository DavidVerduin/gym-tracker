import assert from 'node:assert/strict';
import fs from 'node:fs';
import { after, before, test } from 'node:test';
import { themeOf } from '../../shared/src/themes.js';
import { adb, airplane, alike, APP, helper, home, kill, online, open, photo, pixels, reset, screen, sh, shade, sleep, touch, unlock, until, web } from './movil.mjs';
import { createServer, type } from './servidor.mjs';
import { inApp, inNotice, near } from './tiempo.mjs';

const server = createServer(4731), SPOTIFY = 'com.spotify.music';
before(async () => { helper(); adb('install', '-r', 'test-results/apk/musica-spotify.apk'); await server.start(); });
after(async () => { airplane(false); await shade(false); await unlock(); await server.end(); });

const fresh = async () => { reset(); sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); return open(); };
const back = async () => { sh('input keyevent KEYCODE_BACK'); await sleep(500); };
const keyboard = () => /mInputShown=true/.test(sh('dumpsys input_method'));
const inFront = () => sh('dumpsys activity activities').split('\n').some((l) => /(topResumedActivity|mResumedActivity|ResumedActivity)[=:]/.test(l) && l.includes(APP));
const dialogs = (app) => app.eval('document.querySelectorAll("[role=dialog], dialog[open]").length');
/** Empieza una sesión con estos ejercicios, buscándolos uno a uno. */
async function begin(app, names) {
  await app.tap('Empezar una sesión vacía'); await app.tap('Añadir ejercicio');
  for (const n of names) { await app.eval(`(() => { const i = document.querySelector('exercise-picker input[type=search]'); i.value = ${JSON.stringify(n)}; i.dispatchEvent(new Event('input')); })()`); await app.tap(n); await until(`se añade ${n}`, () => app.eval('document.querySelector("exercise-picker li").innerText.includes("Añadido")')); }
  await app.tap('Listo'); await until('se cierra el buscador', async () => (await dialogs(app)) === 0);
}
const card = (app, name) => app.eval(`[...document.querySelectorAll('session-card')].find((c) => c.innerText.includes(${JSON.stringify(name)})).innerText`);

test('T11-C1 · el panel y la notificación marcan siempre el mismo tiempo', async () => {
  const app = await fresh(); await begin(app, ['Dominadas']); await app.tap('Iniciar'); await sleep(2500); await shade(true);
  const both = async (running, what) => { const n = await inNotice(), t = await inApp(app); assert.equal(n.running, running, what); near(n.at, t, running ? 3 : 0, what); return t; };
  await both(true, 'en marcha'); await touch('Pausa'); await app.see('Seguir'); const at = await both(false, 'pausado desde la notificación'); await shade(false);
  await app.tap('Seguir'); await sleep(2500); await shade(true); assert.ok((await both(true, 'seguido desde el panel')) > at); await touch('Reiniciar'); await until('vuelve a empezar', async () => (await inApp(app)) < 3); await both(true, 'reiniciado desde la notificación'); await shade(false);
  await app.tap('Pausa'); await app.see('Seguir'); await app.tap('Reiniciar'); await until('a cero', async () => (await inApp(app)) === 0); assert.match(await card(app, 'Dominadas'), /0 de 3/); app.close();
});

test('T11-C2 · la pantalla no se apaga durante la sesión y vuelve a lo normal al terminar', async () => {
  // Las banderas de la ventana de la aplicación, no de las que haya alrededor.
  const lit = () => /^\s*fl=.*KEEP_SCREEN_ON/.test(sh(`dumpsys window windows | grep -A8 'Window{.*${APP}.MainActivity}:' | grep -m1 ' fl='`));
  // Mientras la prueba está conectada a la interfaz, Chrome mantiene la pantalla encendida por su cuenta: se mira desconectado.
  let app = await fresh(); const is = async (on, what) => { app.close(); await until(what, () => lit() === on); app = await web(); };
  await is(false, 'sin sesión se puede apagar'); await begin(app, ['Dominadas']); await is(true, 'encendida en la sesión'); await app.tap('Ajustes'); await app.tap('Pantalla encendida'); await is(false, 'se quita en Ajustes'); await app.tap('Pantalla encendida'); await is(true, 'y se vuelve a poner');
  await back(); await app.tap('+1 serie de Dominadas'); await app.tap('Terminar sesión'); await app.see('Resumen'); await is(false, 'al terminar vuelve a lo normal'); app.close();
});

test('T11-C3 · una sesión entera en modo avión, con imágenes y saliendo a otra aplicación, llega completa al servidor', async () => {
  let app = await fresh(); fs.mkdirSync(`${server.dir}/catalogo`, { recursive: true });
  const jpeg = Buffer.from(await app.eval(`(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#8c4038'; g.fillRect(0, 0, 600, 400); g.fillStyle = '#e3ae8c'; g.fillRect(330, 60, 160, 300); return c.toDataURL('image/jpeg').split(',')[1]; })()`), 'base64'); for (const id of ['c-pullups', 'c-plank', 'c-barbell-squat']) fs.writeFileSync(`${server.dir}/catalogo/${id}.jpg`, jpeg);
  await app.tap('Ajustes'); await app.tap('Cuenta'); await server.enter(app); await app.see('Todo está subido'); await app.tap('Volver'); await app.tap('Sesión'); await begin(app, ['Dominadas', 'Plancha', 'Sentadilla con barra']); await until('llegan las tres fotos', () => app.eval('document.querySelectorAll("session-card img").length === 3'));
  airplane(true); await until('se queda sin conexión', () => app.eval('!navigator.onLine')); await app.tap('Iniciar'); await app.tap('+1 serie de Dominadas'); await until('apuntada', async () => /1 de 3/.test(await card(app, 'Dominadas'))); app.close();
  sh('am start -W -a android.settings.SETTINGS'); await sleep(2000); await kill(); // mientras se está en otra aplicación, Android cierra la nuestra
  app = await open(); await until('sigue la sesión, con sus fotos', () => app.eval('document.querySelectorAll("session-card img").length === 3 && [...document.querySelectorAll("session-card img")].every((i) => i.naturalWidth > 0)')); assert.match(await card(app, 'Dominadas'), /1 de 3/); assert.ok((await inApp(app)) > 2); photo('30-sin-conexion');
  await app.tap('+1 serie de Dominadas'); await app.tap('+1 serie de Sentadilla con barra'); await type(app, 'Peso', '82,5'); await app.tap('Marcar todas hechas'); await app.see('Todas hechas'); await back(); await app.tap('+1 serie de Plancha'); await until('apuntada', async () => /1 de 3/.test(await card(app, 'Plancha'))); await app.tap('Terminar sesión'); await app.see('Resumen'); photo('31-resumen'); assert.equal(server.stored('set').length, 0);
  airplane(false); await online(); await until('llega todo al servidor', () => server.stored('set').length === 6, 90_000); const items = server.stored('item'), by = (x) => { const i = items.find((e) => e.exercise === x).id; return server.stored('set').filter((s) => s.item === i).sort((a, b) => a.slot - b.slot).map((s) => [s.slot, s.weight, s.reps, s.secs]); };
  assert.deepEqual(by('c-pullups'), [[0, null, 10, null], [1, null, 10, null]]); assert.deepEqual(by('c-barbell-squat'), [0, 1, 2].map((n) => [n, 82500, 10, null])); assert.deepEqual(by('c-plank'), [[0, null, null, 30]]); const [s] = server.stored('session'); assert.ok(s.end > s.start); app.close();
});

test('T11-C4 · «Atrás» cierra la ficha, no la aplicación, y nunca pierde lo apuntado', async () => {
  let app = await fresh(); await begin(app, ['Dominadas', 'Plancha']); const closed = async (what) => { await until(`se abre ${what}`, async () => (await dialogs(app)) > 0); await back(); await until(what, async () => (await dialogs(app)) === 0); assert.ok(inFront(), what); };
  await app.tap('Dominadas'); await app.tap('Más repeticiones'); await app.tap('Marcar todas hechas'); await app.see('Todas hechas'); await closed('la ficha'); assert.match(await card(app, 'Dominadas'), /3 de 3 series\s+11 repeticiones/); await app.tap('Dominadas'); await app.tap('Histórico'); await closed('el histórico');
  await app.tap('Añadir ejercicio'); await closed('el buscador'); await app.tap('Añadir ejercicio'); await app.tap('Nuevo ejercicio'); await until('sale el teclado', keyboard); await back(); await until('primero se va el teclado', () => !keyboard()); assert.equal(await dialogs(app), 2); await back(); await until('solo se cierra el formulario', async () => (await dialogs(app)) === 1); await closed('y después el buscador');
  await app.tap('Cómo se activa'); await closed('la guía de la música'); await app.tap('Preparar'); await app.tap('Busca entre'); await app.see('776 ejercicios'); await app.tap('Crunch abdominal'); await closed('el detalle'); await back(); await app.see('Busca entre'); await back(); assert.match(await card(app, 'Dominadas'), /3 de 3/);
  // En la principal deja la aplicación detrás, sin cerrarla.
  await app.tap('+1 serie de Plancha'); await until('apuntada', async () => /1 de 3/.test(await card(app, 'Plancha'))); await back(); await until('deja paso a la pantalla de inicio', () => !inFront()); app.close(); app = await open(); assert.match(await card(app, 'Plancha'), /1 de 3/); await app.tap('Terminar sesión'); await app.see('Resumen'); await back(); await app.see('¿Qué toca hoy?'); assert.ok(inFront()); app.close();
});

test('detrás de las barras del móvil hay el color de la aplicación, no una franja oscura', async () => {
  const app = await fresh(), color = (k) => app.eval(`getComputedStyle(document.documentElement).getPropertyValue('--${k}').trim()`), sky = async () => themeOf(await app.eval('document.documentElement.dataset.theme'), true).art[2];
  // El punto a 180 cae justo debajo de la barra de estado: ahí Android pondría la suya, con el título, si se le deja.
  const both = (what, bottom) => until(what, async () => { const now = pixels([4, 60], [4, 180], [4, -8]), top = await sky(), want = [top, top, bottom ?? await color('surface')]; return now.every((c, i) => alike(c, want[i])) || Promise.reject(new Error(`${now} y no ${want}`)); });
  await app.tap('Ajustes'); for (const t of ['Coral', 'Bosque']) { await app.tap(t); await both(t); } await app.tap('Menta'); await app.tap('Sesión');
  await begin(app, ['Dominadas']); await both('en la sesión, la música va en negro', '#000000'); await app.eval('window.saltos = 0; addEventListener("resize", () => saltos++)'); await app.tap('Iniciar'); await app.see('Pausa'); await both('con el cronómetro en marcha', '#000000'); assert.equal(await app.eval('saltos'), 0, 'la interfaz no se mueve'); photo('33-barras'); app.close();
});

test('T22-C1, T22-C2 · la música llega al borde de la pantalla: con gestos, el mismo hueco arriba y abajo; con los tres botones, por encima de ellos', async () => {
  const mode = async (name) => { sh(`cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.${name}`); await sleep(1500); }, tall = Number(/(\d+)x(\d+)/.exec(sh('wm size'))[2]), scale = Number(/(\d+)/.exec(sh('wm density'))[1]) / 160, before = sh('settings get secure navigation_mode') === '2' ? 'gestural' : 'threebutton';
  // Lo que queda por debajo se mide hasta el borde del móvil, no de la interfaz: si el sistema pintara su franja aparte, aquí se vería.
  const gaps = (app) => app.eval(`(() => { const b = document.querySelector('ui-music section').getBoundingClientRect(), l = [...document.querySelectorAll('ui-music section > button')].map((e) => e.getBoundingClientRect()); return { above: Math.min(...l.map((r) => r.top)) - b.top, below: ${tall / scale} - Math.max(...l.map((r) => r.bottom)), keys: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--safe-area-inset-bottom')) }; })()`);
  try {
    await mode('gestural'); let app = await fresh(); await begin(app, ['Dominadas']); await until('con gestos, mismo hueco', async () => { const g = await gaps(app); return (g.keys < 36 && Math.abs(g.above - g.below) < 1.5) || Promise.reject(new Error(JSON.stringify(g))); }); photo('34-musica-gestos'); await app.tap('Cómo se activa'); await app.see('Manejar la música desde aquí'); await app.tap('Ahora no');
    app.close(); await mode('threebutton'); await kill(); app = await open(); await app.see('Dominadas'); await until('con botones, por encima', async () => { const g = await gaps(app); return (g.keys >= 36 && Math.abs(g.above + g.keys - g.below) < 1.5) || Promise.reject(new Error(JSON.stringify(g))); }); photo('35-musica-botones'); await app.tap('Cómo se activa'); await app.see('Manejar la música desde aquí'); app.close();
  } finally { await mode(before); }
});

test('T20-C5 · con el dedo, un aviso se quita deslizándolo y lo apuntado se queda', async () => {
  const app = await fresh(); await begin(app, ['Dominadas', 'Plancha']);
  // En 1 ms solo llegan dónde empieza y dónde acaba, encima de «Deshacer»: no es un toque en él.
  for (const [dir, n, ms] of [[1, 1, 1], [-1, 2, 150]]) {
    await app.tap('+1 serie de Plancha'); await until('apuntada', async () => new RegExp(`${n} de 3`).test(await card(app, 'Plancha'))); const y = await until('sale el aviso', () => app.eval('(() => { const b = document.querySelector("ui-toasts p")?.getBoundingClientRect(); return b && Math.round((b.y + b.height / 2) * devicePixelRatio); })()')); // la aplicación ocupa la pantalla entera, también detrás de las barras
    await sleep(500); // recién salido no se deja tocar, para no quitarlo sin querer
    sh(`input swipe 540 ${y} ${540 + dir * 400} ${y} ${ms}`); await until('se quita el aviso', () => app.eval('!document.querySelector("ui-toasts p")'), 2500); await sleep(600); /* deshacer tarda un poco más que quitar el aviso */ assert.ok(inFront(), 'no se ha tocado lo que hay detrás, que abre Spotify'); assert.match(await card(app, 'Plancha'), new RegExp(`${n} de 3`));
  }
  // Y ya de paso: el que se empezó ha pasado delante.
  assert.deepEqual(await app.eval('[...document.querySelectorAll("session-card b")].map((b) => b.innerText)'), ['Plancha', 'Dominadas']); app.close();
});

test('T11-C5 · sin nada sonando, la barra de música lo dice y ofrece abrir Spotify', async () => {
  reset(); sh(`cmd notification allow_listener ${APP}/.MusicAccess`); sh(`am force-stop ${SPOTIFY}`); const app = await open(); await begin(app, ['Dominadas']); await app.see('No suena nada'); photo('32-sin-musica'); await app.tap('Abrir Spotify'); await until('se abre Spotify', () => screen().some((n) => n.text === 'Pantalla de Spotify de prueba')); await home(); app.close();
});
