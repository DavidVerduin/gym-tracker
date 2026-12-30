import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { appLink } from '../../shared/src/account.js';
import { open, photo, reset, sh, stop, unlock, web } from './movil.mjs';
import { createServer, type } from './servidor.mjs';

const server = createServer(4731), HOME = 'Empezar una sesión vacía', INVITED = 'Te han invitado a Ogagym';
before(() => server.start());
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
