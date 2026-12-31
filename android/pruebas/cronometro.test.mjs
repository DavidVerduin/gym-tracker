import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, helper, home, kill, lock, open, photo, reset, sh, shade, sleep, touch, unlock, until, web } from './movil.mjs';
import { inApp, inNotice, near, onTick } from './tiempo.mjs';

const allow = (yes) => sh(`pm ${yes ? 'grant' : 'revoke'} ${APP} android.permission.POST_NOTIFICATIONS`);
before(() => { helper(); });
after(async () => { await shade(false); await unlock(); });

test('T02-C1 · con otra aplicación delante o el móvil bloqueado, la notificación sigue avanzando', async () => {
  reset(); allow(true); const app = await open(); await app.tap('Iniciar'); await app.see('Pausa'); app.close();
  sh('am start -W -a android.settings.SETTINGS'); await shade(true); photo('02-notificacion');
  const advances = async (what) => { const a = await inNotice(); await sleep(4000); const b = await inNotice(); near(b.at - a.at, (b.read - a.read) / 1000, 2, what); assert.ok(b.at > a.at); };
  await advances('con otra aplicación');
  await shade(false); await lock(); photo('03-bloqueado');
  await advances('bloqueado'); await unlock();
});

test('T02-C2 · pausar, seguir y reiniciar desde la notificación hace lo mismo que en la aplicación', async () => {
  reset(); allow(true); let app = await open(); await app.tap('Iniciar'); await sleep(3000);
  const both = async (running, what) => { const n = await inNotice(), t = await inApp(app); assert.equal(n.running, running, what); near(n.at, t, running ? 3 : 0, what); await app.see(running ? 'Pausa' : /Seguir|Iniciar/); return t; };
  await shade(true); await both(true, 'en marcha');
  await touch('Pausa'); await until('la aplicación se entera', async () => /Seguir/.test(await app.text())); const paused = await both(false, 'en pausa'); assert.ok(paused >= 3); await sleep(2000); assert.equal(await both(false, 'sigue en pausa'), paused);
  await touch('Seguir'); await app.see('Pausa'); assert.ok((await both(true, 'otra vez en marcha')) >= paused);
  await touch('Reiniciar'); assert.ok((await both(true, 'reiniciado')) < paused + 2);
  // Y al revés: lo que se toca dentro se ve fuera.
  await shade(false); await app.tap('Pausa'); await shade(true); await both(false, 'pausado desde dentro'); app.close();
});

test('T02-C3 · si Android cierra la aplicación, al volver el tiempo es el correcto', async () => {
  reset(); allow(true); let app = await open(); await app.tap('Iniciar'); await sleep(1500);
  const from = await onTick(app); app.close(); await home(); await kill(); await sleep(5000);
  await shade(true); const outside = await inNotice(); assert.ok(outside.at >= from.at + 5, 'la notificación sigue sin la aplicación'); await shade(false);
  app = await open(); const now = await onTick(app); near(now.at - from.at, (now.read - from.read) / 1000, 1, 'al volver'); app.close();
  // Los botones funcionan con la aplicación cerrada.
  await home(); await kill(); await shade(true); await touch('Pausa'); const stopped = await until('se ha parado', async () => { const n = await inNotice(); return n.running ? null : n; }); await shade(false); // antes Android tiene que despertarla
  app = await open(); assert.equal(await inApp(app), stopped.at); await app.see('Seguir'); app.close();
});

test('T02-C5 · sin permiso de notificaciones lo explica y el cronómetro sigue funcionando', async () => {
  reset(); const app = await open(); await app.tap('Iniciar');
  await touch(/^(No permitir|Don.t allow)$/i); await app.see('el tiempo solo se ve aquí dentro'); photo('04-sin-permiso');
  const a = await onTick(app); await sleep(3000); const b = await onTick(app); near(b.at - a.at, (b.read - a.read) / 1000, 1, 'dentro'); await app.tap('Pausa'); await app.see('Seguir'); await app.tap('Reiniciar'); await until('a cero', async () => (await inApp(app)) === 0);
  assert.equal(sh(`dumpsys notification --noredact | grep -c "pkg=${APP} " || true`), '0');
  await app.tap('Iniciar'); await app.tap('Permitir'); await touch(/^(Permitir|Allow)$/i); await until('el aviso desaparece', async () => !/aquí dentro/.test(await app.text())); await shade(true); await inNotice(); app.close();
});
