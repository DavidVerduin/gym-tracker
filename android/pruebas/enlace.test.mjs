import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { appLink } from '../../shared/src/account.js';
import { APP, helper, open, photo, reset, screen, sh, sleep, stop, unlock, until, web } from './movil.mjs';
import { createServer, type } from './servidor.mjs';

const server = createServer(4731), HOME = 'Empezar una sesión vacía', INVITED = 'Te han invitado a Ogagym';
before(async () => { helper(); await server.start(); });
after(() => server.end());
/** Como al tocar el enlace en el navegador: no se dice qué aplicación tiene que abrirlo. */
const follow = (code, more = '') => sh(`am start -W ${more} -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d '${appLink(server.url, code)}'`);
const filled = async (app) => assert.equal(await app.eval('document.querySelector("[name=server]").value'), server.url);

test('T25-C3 · el enlace de la invitación abre la app con la dirección y el código puestos, cerrada y abierta', async () => {
  reset(); await unlock(); const first = await server.invite(); follow(first); let app = await web(); await app.see(INVITED); await filled(app); photo('150-enlace');
  // Con el icono, o desde las recientes, la aplicación se abre como siempre: el enlace ya se atendió.
  app.close(); stop(); app = await open(); await app.see(HOME); assert.doesNotMatch(await app.text(), /Te han invitado/);
  app.close(); stop(); follow(first, '-f 0x10100000'); app = await web(); await app.see(HOME); await new Promise((r) => setTimeout(r, 1500)); assert.doesNotMatch(await app.text(), /Te han invitado/);
  // Ya abierta: sigue la misma, con otra invitación, y con ella se crea la cuenta.
  const second = await server.invite(); follow(second); await app.see(INVITED); await filled(app); assert.match(await app.eval('location.hash'), new RegExp(second.slice(-4)));
  await type(app, 'Usuario', 'de-casa'); await type(app, 'Contraseña', 'tres gatos en bici'); await app.tap('Crear cuenta'); await app.see('Hola, de-casa'); await app.see(HOME); photo('151-cuenta-creada');
  const { accounts } = await server.admin('GET', '/admin/accounts'), { invites } = await server.admin('GET', '/admin/invites'); assert.deepEqual(accounts.map((a) => a.username).sort(), ['de-casa', 'oga']); assert.equal(invites.length, 1); app.close();
});

test('T26-C6 · quien administra copia la invitación y la comparte con el menú de Android', async () => {
  reset(); const app = await open(); await app.tap('Ajustes'); await app.tap('Cuenta'); await server.enter(app); await app.see('Todo está subido');
  await app.tap('Volver'); await app.tap('Cuentas de la casa'); await app.see('Invitar'); await app.tap('Crear invitación'); await app.see('/invitacion#'); photo('152-invitar'); const link = await app.eval('document.querySelector("invite-link .link").textContent'); assert.ok(link.startsWith(`${server.url}/invitacion#`));
  await app.tap('Compartir'); await until('el menú de Android enseña el enlace', () => screen().some((n) => n.from !== APP && n.text.includes(link))); await sleep(500); photo('153-compartir'); sh('input keyevent KEYCODE_BACK'); await until('se vuelve a la aplicación', () => screen().some((n) => n.from === APP)); await app.see('/invitacion#');
  // Se copia, y se pega como lo haría una persona.
  await app.tap('Copiar'); await app.see('Enlace copiado'); await app.eval('(() => { const i = document.querySelector("[name=address]"); i.value = ""; i.focus(); })()'); await sleep(300); sh('input keyevent KEYCODE_PASTE'); await until('se ha pegado', async () => (await app.eval('document.querySelector("[name=address]").value')) === link); app.close();
});
