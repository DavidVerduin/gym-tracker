import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { adb, airplane, APP, helper, home, open, photo, reset, screen, sh, sleep, touch, until } from './movil.mjs';

const P = { uno: 'io.github.davidverduin.gymtracker.uno', dos: 'io.github.davidverduin.gymtracker.dos', spotify: 'com.spotify.music' };
/** Da o quita el permiso y espera a que Android lo aplique, que tarda unas décimas: la aplicación solo lo mira al abrirse. */
const allow = async (yes) => { sh(`cmd notification ${yes ? 'allow' : 'disallow'}_listener ${APP}/.MusicAccess`); await until('se aplica el permiso', () => sh('settings get secure enabled_notification_listeners').includes(`${APP}/`) === yes); };
const player = (who, order, at) => sh(`am start-foreground-service -n ${P[who]}/musica.Player --es orden ${order}${at === undefined ? '' : ` --ei punto ${at * 1000}`}`);
/** Por qué segundo va la canción según la barra. Cada una dura 200. */
const second = (app) => app.eval('parseFloat(document.querySelector("ui-music [role=progressbar]").style.width) * 2');
/** Las órdenes que han recibido los reproductores, en orden. */
const got = () => sh('logcat -d -s musica:I -v raw').split('\n').filter((l) => /^(Uno|Dos) /.test(l));
const quiet = () => { for (const p of Object.values(P)) sh(`am force-stop ${p}`); sh('logcat -c'); };
const start = async (permission = true) => { quiet(); reset(); sh(`pm grant ${APP} android.permission.POST_NOTIFICATIONS`); if (permission) await allow(true); const app = await open(); await app.tap('Empezar una sesión vacía'); await app.see('Añade el primer ejercicio'); return app; }; // la música solo sale con una sesión en marcha

before(() => { helper(); for (const p of Object.keys(P)) adb('install', '-r', `test-results/apk/musica-${p}.apk`); });
after(() => { airplane(false); quiet(); });

async function controls(app) {
  player('uno', 'play'); await app.see('Canción 1 de Uno'); await app.see('Grupo Uno'); assert.match(await app.eval('document.querySelector("ui-music img").src.slice(0, 23)'), /^data:image\/jpeg;base64/);
  await app.tap('Pausar música'); await until('se enseña en pausa', () => app.eval('!!document.querySelector("[aria-label=\'Reproducir música\']")'));
  await app.tap('Reproducir música'); await until('se enseña sonando', () => app.eval('!!document.querySelector("[aria-label=\'Pausar música\']")'));
  await app.tap('Canción siguiente'); await app.see('Canción 2 de Uno'); await app.tap('Canción anterior'); await app.see('Canción 1 de Uno');
  assert.deepEqual(got(), ['Uno pause', 'Uno play', 'Uno next', 'Uno previous']);
}

test('T03-C1 · enseña lo que suena y los cuatro botones lo controlan', async () => { const app = await start(); await app.see('No suena nada'); await controls(app); photo('10-musica'); app.close(); });

test('T03-C2 · funciona en modo avión, sin cuenta y sin claves', async () => { airplane(true); try { const app = await start(); await controls(app); app.close(); } finally { airplane(false); } });

test('T03-C3 · con dos aplicaciones de música, controla la que está sonando', async () => {
  const app = await start(); player('uno', 'pause'); player('dos', 'play'); await app.see('Canción 1 de Dos'); await app.tap('Canción siguiente'); await app.see('Canción 2 de Dos');
  player('dos', 'pause'); player('uno', 'play'); await app.see('Canción 1 de Uno'); await app.tap('Pausar música'); await sleep(800); await app.see('Canción 1 de Uno'); // en pausa las dos, sigue con la última
  await app.tap('Reproducir música'); await until('llega la orden', () => got().length === 3); assert.deepEqual(got(), ['Dos next', 'Uno pause', 'Uno play']); app.close();
});

test('T21-C1, T21-C2 · la línea va donde la canción: avanza, se para y salta con ella', async () => {
  const app = await start(), at = (what, from, to) => until(what, async () => { const s = await second(app); return s >= from && s <= to; }, 8000);
  player('uno', 'play', 100); await app.see('Canción 1 de Uno'); await at('va por la mitad', 100, 106); const t0 = Date.now(), s0 = await second(app); await sleep(6000); photo('13-avance'); const gone = (Date.now() - t0) / 1000; assert.ok(Math.abs(await second(app) - s0 - gone) <= 2, 'avanza al ritmo de la canción');
  await app.tap('Pausar música'); await until('se enseña en pausa', () => app.eval('!!document.querySelector("[aria-label=\'Reproducir música\']")')); const still = await second(app); await sleep(2500); assert.equal(await second(app), still, 'en pausa no avanza');
  player('uno', 'play', 180); await at('salta a otro punto', 180, 186); await app.tap('Canción siguiente'); await app.see('Canción 2 de Uno'); await at('otra canción, desde el principio', 0, 6); app.close();
});

test('T03-C4 · sin permiso explica cómo darlo, abre Spotify y lo demás funciona', async () => {
  const app = await start(false); player('uno', 'play'); await app.see('Maneja aquí tu música'); assert.ok(!(await app.text()).includes('Canción 1')); photo('11-musica-sin-permiso');
  await app.tap('Iniciar'); await app.see('Pausa'); await app.tap('Reiniciar');
  await app.tap('Abrir Spotify'); await until('se abre Spotify', () => screen().some((n) => n.text === 'Pantalla de Spotify de prueba')); await open().then((a) => a.close());
  await app.tap('Cómo se activa'); await app.tap('Dar permiso'); await until('se abre el ajuste del permiso', () => screen().some((n) => /manejar la música/.test(n.text) || /settings/.test(n.from))); photo('12-permiso-android');
  await allow(true); await open().then((a) => a.close()); await app.see('Listo, ya está activado'); await app.see('Canción 1 de Uno');
  // Si se lo quitan después, vuelve a explicarlo.
  await home(); await allow(false); await open().then((a) => a.close()); await app.see('Maneja aquí tu música'); app.close();
});
