import { Browser, expect, Page, test } from '@playwright/test';
import jsQR from 'jsqr';
import { enter, login, newAccount, newAdmin, run, serveShared, session, sessions, sign, stale } from './account';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { music, native, orders, timer } from './native';

const PASS = 'tres gatos en bici';
let n = 0;
const someone = () => ({ user: `vecino-${process.pid}-${++n}`, password: PASS });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const line = (page: Page, user: string) => page.getByRole('listitem').filter({ has: page.getByRole('button', { name: `Gestionar ${user}`, exact: true }) });
const link = (page: Page) => page.locator('invite-link .link');
const code = async (page: Page) => (await link(page).textContent())!.split('#')[1];
/** Otra persona, en su propio dispositivo. */
async function other(browser: Browser) { const page = await (await browser.newContext()).newPage(); await serveShared(page); return page; }
async function admin(page: Page) { const a = newAdmin(); await serveShared(page); await enter(page, a); await page.goto('/cuentas'); await expect(page.getByRole('heading', { name: 'Invitar' })).toBeVisible(); return a; }
async function manage(page: Page, user: string) { await button(page, `Gestionar ${user}`).click(); const box = page.getByRole('dialog', { name: user }); await expect(box).toBeVisible(); return box; }
/** Lo que lee un lector de QR en lo que se ve en la pantalla. */
async function readQr(page: Page) {
  const png = (await page.getByRole('img', { name: 'Código QR del enlace' }).screenshot()).toString('base64');
  const { data, width, height } = await page.evaluate(async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); return { data: [...g.getImageData(0, 0, i.width, i.height).data], width: i.width, height: i.height }; }, png);
  return jsQR(new Uint8ClampedArray(data), width, height)?.data;
}

test('T26-C1 · solo la ve quien administra, y pasados 15 minutos vuelve a pedir la contraseña', async ({ page, browser }, info) => {
  const errors = errorsOf(page), plain = await other(browser), a = newAdmin(); await plain.goto('/ajustes'); await expect(plain.getByRole('link', { name: 'Cuenta' })).toHaveCount(1); await expect(plain.getByText('Cuentas de la casa')).toHaveCount(0);
  await enter(plain); await plain.goto('/ajustes'); await expect(plain.getByRole('link', { name: /^Cuenta/ })).toHaveCount(1); await plain.goto('/cuentas'); await expect(plain.getByText('Aquí solo entra quien administra')).toBeVisible(); await expect(plain.getByRole('heading', { name: 'Invitar' })).toHaveCount(0); await shot(plain, info, '170-no-administra'); await plain.context().close();
  await enter(page, a); await page.goto('/ajustes'); await page.getByRole('link', { name: 'Cuentas de la casa' }).click(); await expect(line(page, a.user)).toContainText('Administra'); await shot(page, info, '171-cuentas');
  stale(a.user); await page.reload(); const ask = page.getByRole('dialog', { name: 'Escribe tu contraseña' }); await expect(ask).toBeVisible(); await expect(page.getByRole('heading', { name: 'Invitar' })).toHaveCount(0);
  await ask.getByLabel('Tu contraseña').fill('no-es-esta'); await button(page, 'Seguir').click(); await expect(ask.getByRole('alert')).not.toBeEmpty(); await shot(page, info, '172-contrasena');
  await button(page, 'Cancelar').click(); await expect(page.getByText('Para seguir hace falta tu contraseña')).toBeVisible(); await button(page, 'Volver a probar').click(); await ask.getByLabel('Tu contraseña').fill(a.password); await page.keyboard.press('Enter'); await expect(ask).toBeHidden(); await expect(page.getByRole('heading', { name: 'Invitar' })).toBeVisible();
  // Si caduca con la pantalla abierta, se pide al hacer algo, y sigue con lo que se estaba haciendo.
  stale(a.user); await button(page, 'Crear invitación').click(); await ask.getByLabel('Tu contraseña').fill(a.password); await button(page, 'Seguir').click(); await expect(link(page)).toContainText('/invitacion#'); expect(errors).toEqual([]);
});

test('T26-C2 · el enlace y el QR dicen lo mismo, también al cambiar la dirección', async ({ page, baseURL }, info) => {
  await admin(page); await page.getByLabel(/^Para quién/).fill('Ana'); await button(page, 'Crear invitación').click(); const box = page.getByRole('dialog', { name: 'Invitación para Ana' }); await expect(box).toBeVisible();
  await expect(link(page)).toHaveText(new RegExp(`^${baseURL}/invitacion#[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$`)); expect(await readQr(page)).toBe(await link(page).textContent()); await expect(box).toContainText('solo vale en este mismo equipo'); await shot(page, info, '173-invitacion-qr');
  const same = await code(page), address = box.getByLabel('Dirección del servidor'); await address.fill('casa.example.ts.net'); await expect(link(page)).toHaveText(`https://casa.example.ts.net/invitacion#${same}`); expect(await readQr(page)).toBe(await link(page).textContent()); await expect(box).not.toContainText('sin cifrar');
  await address.fill('servidor:4600'); await expect(link(page)).toHaveText(`http://servidor:4600/invitacion#${same}`); expect(await readQr(page)).toBe(await link(page).textContent()); await expect(box).toContainText('sin cifrar');
  await address.fill('http://gym.example.com'); await expect(box).toContainText('https://'); await expect(link(page)).toHaveCount(0); await expect(page.getByRole('img', { name: 'Código QR del enlace' })).toHaveCount(0);
  // Se acuerda de la última que valía.
  await address.fill('servidor:4600'); await button(page, 'Hecho').click(); await button(page, 'Crear invitación').click(); await expect(link(page)).toContainText('http://servidor:4600/invitacion#'); expect(await code(page)).not.toBe(same);
});

test('T26-C3 · una persona invita, la otra crea su cuenta con el enlace y cada una ve solo lo suyo', async ({ page, browser }) => {
  await admin(page); await run(page, [session('De quien administra')]); const guest = await other(browser), me = someone(); await page.getByLabel(/^Para quién/).fill(me.user); await button(page, 'Crear invitación').click();
  await guest.goto((await link(page).textContent())!); await sign(guest, me); await expect(guest.getByText(`Hola, ${me.user}`)).toBeVisible(); await run(guest, [session('De la invitada')]); await guest.goto('/cuenta'); await expect(guest.getByText('Todo está subido')).toBeVisible();
  // Al cerrar el enlace ya sale en la lista, y la invitación se ha gastado.
  await button(page, 'Hecho').click(); await expect(line(page, me.user)).toContainText('1 dispositivo · visto el'); await expect(button(page, `Anular Invitación para ${me.user}`)).toHaveCount(0);
  await page.goto('/cuenta'); await expect(page.getByText('Todo está subido')).toBeVisible(); expect(await sessions(page)).toEqual(['De quien administra']); expect(await sessions(guest)).toEqual(['De la invitada']); await guest.goto('/ajustes'); await expect(guest.getByText('Cuentas de la casa')).toHaveCount(0); await guest.context().close();
});

test('T26-C4 · cambiar el nombre, dar y quitar la administración, y contraseña nueva', async ({ page, browser }, info) => {
  await admin(page); const a = newAccount(), guest = await other(browser), renamed = `${a.user}.b`; await enter(guest, a); await page.reload(); const done = (text: string) => expect(page.getByRole('status').filter({ hasText: text })).toBeVisible();
  let box = await manage(page, a.user); await shot(page, info, '174-gestionar'); await box.getByLabel('Usuario').fill('ñu'); await button(page, 'Cambiar el nombre').click(); await expect(box.getByRole('alert')).toContainText('3 a 30 letras');
  await box.getByLabel('Usuario').fill(renamed); await button(page, 'Cambiar el nombre').click(); await done(`Ahora se llama «${renamed}»`); await expect(line(page, renamed)).toBeVisible(); await guest.reload(); await expect(guest.getByRole('heading', { name: `Hola, ${renamed}` })).toBeVisible();
  box = await manage(page, renamed); await box.getByRole('switch', { name: /Administra/ }).click(); await done('ya administra'); await expect(line(page, renamed)).toContainText('Administra'); await guest.goto('/ajustes'); await guest.getByRole('link', { name: 'Cuentas de la casa' }).click(); await expect(guest.getByRole('heading', { name: 'Invitar' })).toBeVisible();
  box = await manage(page, renamed); await box.getByRole('switch', { name: /Administra/ }).click(); await done('ya no administra'); await button(guest, 'Crear invitación').click(); await expect(guest.getByText('Aquí solo entra quien administra')).toBeVisible();
  // La contraseña la pone la otra persona, y quien administra no la ve.
  box = await manage(page, renamed); await button(page, 'Enlace para otra contraseña').click(); await expect(page.getByRole('dialog', { name: `Contraseña nueva para «${renamed}»` })).toBeVisible(); expect(await readQr(page)).toBe(await link(page).textContent());
  await guest.goto((await link(page).textContent())!); await guest.getByLabel('Contraseña nueva').fill(PASS); await button(guest, 'Guardar y entrar').click(); await expect(guest.getByText('Contraseña cambiada')).toBeVisible(); await guest.context().close();
  const again = await other(browser); await enter(again, { user: renamed, password: PASS }); await again.context().close();
});

test('T26-C4 · bloquear, desbloquear y borrar, que pide escribir el nombre', async ({ page, browser }) => {
  await admin(page); const a = newAccount(), guest = await other(browser); await enter(guest, a); await run(guest, [session('Suya')]); await guest.reload(); await expect(guest.getByText('Todo está subido')).toBeVisible(); await page.reload();
  let yes = false; page.on('dialog', (d) => (yes ? d.accept() : d.dismiss())); let box = await manage(page, a.user); await button(page, 'Bloquear').click(); await expect(box).toBeVisible(); yes = true; await button(page, 'Bloquear').click(); await expect(line(page, a.user)).toContainText('Bloqueada');
  await button(guest, 'Sincronizar ahora').click(); await expect(guest.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible(); await login(guest, a); await expect(guest.getByRole('alert')).toContainText('está bloqueada'); expect(await sessions(guest)).toEqual(['Suya']);
  box = await manage(page, a.user); await expect(button(page, 'Enlace para otra contraseña')).toHaveCount(0); await button(page, 'Desbloquear').click(); await expect(line(page, a.user)).not.toContainText('Bloqueada'); await login(guest, a); await expect(guest.getByText('Todo está subido')).toBeVisible();
  box = await manage(page, a.user); await button(page, 'Borrar la cuenta').click(); await expect(box.getByRole('alert')).toContainText(`Escribe «${a.user}»`); await box.getByLabel(/^Para borrar la cuenta/).fill(a.user.toUpperCase()); await button(page, 'Borrar la cuenta').click(); await expect(line(page, a.user)).toHaveCount(0);
  await button(guest, 'Sincronizar ahora').click(); await expect(guest.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible(); await login(guest, a); await expect(guest.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos'); await guest.context().close();
});

test('T26-C4 · con la propia cuenta no se puede bloquear ni borrar, y dejar de administrar se pregunta', async ({ page }) => {
  const a = await admin(page); let yes = false; const said: string[] = []; page.on('dialog', (d) => { said.push(d.message()); return yes ? d.accept() : d.dismiss(); }); const box = await manage(page, a.user);
  for (const x of ['Bloquear', 'Borrar la cuenta', 'Enlace para otra contraseña']) await expect(button(page, x)).toHaveCount(0);
  const rule = box.getByRole('switch', { name: /Administra/ }); await rule.click(); await expect.poll(() => said.length).toBe(1); await expect(rule).toBeChecked(); yes = true; await rule.click(); await expect(page.getByText('Aquí solo entra quien administra')).toBeVisible();
});

test('T26-C5 · las invitaciones sin usar se ven con su fecha, y al anular una su enlace deja de valer', async ({ page, browser }, info) => {
  await admin(page); const who = `Berta ${process.pid}-${++n}`; await page.getByLabel(/^Para quién/).fill(who); await page.getByLabel('Caduca').selectOption('En un día'); await button(page, 'Crear invitación').click(); const url = (await link(page).textContent())!; await button(page, 'Hecho').click();
  const item = page.getByRole('listitem').filter({ hasText: who }), day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Madrid' }); await expect(item).toContainText(`Creada el ${day.format(new Date())}`); await expect(item).toContainText(`caduca el ${day.format(Date.now() + 86_400_000)}`); await shot(page, info, '175-sin-usar');
  const guest = await other(browser); await guest.goto(url); await expect(guest.getByText('Te han invitado a Ogagym')).toBeVisible();
  page.on('dialog', (d) => d.accept()); await button(page, `Anular Invitación para ${who}`).click(); await expect(item).toHaveCount(0); await sign(guest, someone()); await expect(guest.getByRole('alert')).toContainText('no vale'); await guest.reload(); await expect(guest.getByText(/ya se haya usado/)).toBeVisible(); await guest.context().close();
});

test('T26-C6 · copiar funciona con y sin https, y compartir abre el menú del móvil', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => { const w = window as unknown as { shared: string[]; board: Clipboard }; w.shared = []; w.board = navigator.clipboard; Object.defineProperty(navigator, 'share', { value: async (d: ShareData) => { w.shared.push(d.text!); } }); });
  await admin(page); await button(page, 'Crear invitación').click(); const url = (await link(page).textContent())!;
  const pasted = () => page.evaluate(() => (window as unknown as { board: Clipboard }).board.readText()), wipe = () => page.evaluate(() => (window as unknown as { board: Clipboard }).board.writeText('nada'));
  await button(page, 'Copiar').click(); await expect(page.getByText('Enlace copiado')).toBeVisible(); if (browserName === 'chromium') { expect(await pasted()).toBe(url); await wipe(); }
  // Sin https el navegador no da portapapeles.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined })); await page.getByLabel('Dirección del servidor').press('End'); await button(page, 'Copiar').click(); await expect(page.getByText('Enlace copiado')).toBeVisible(); if (browserName === 'chromium') expect(await pasted()).toBe(url);
  await button(page, 'Compartir').click(); expect(await page.evaluate(() => (window as unknown as { shared: string[] }).shared)).toEqual([`Te invito a Ogagym. Abre este enlace para crear tu cuenta: ${url}`]);
});

test('T26-C6 · en la app se comparte con Android, y todo cabe en un móvil pequeño y con la letra al doble', async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await native(page, { Timer: timer, Music: music({ allowed: true, playing: false }), Link: { share: null } }); const a = newAdmin(); await page.goto('/cuenta'); await page.getByLabel('Dirección de tu servidor').fill(new URL(baseURL!).host); await login(page, a); await expect(page.getByText('Todo está subido')).toBeVisible(); await page.goto('/cuentas'); await expect(page.getByRole('heading', { name: 'Invitar' })).toBeVisible();
  const look = async (name: string) => { await fits(page, name); await a11y(page, name); await uncut(page, name); };
  for (const size of ['normal', 'al doble']) {
    if (size === 'al doble') await bigText(page); await look(`cuentas, letra ${size}`); await button(page, 'Crear invitación').click(); await expect(link(page)).toContainText(baseURL!); await look(`enlace, letra ${size}`); await button(page, 'Compartir').click(); await button(page, 'Hecho').click();
    await manage(page, a.user); await look(`gestionar, letra ${size}`); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  expect((await orders(page)).filter((o) => o === 'Link.share')).toHaveLength(2);
});

test('T26-C6 · se usa entera con el teclado', async ({ page }) => {
  const a = await admin(page); await page.getByLabel(/^Para quién/).focus(); await page.keyboard.type('Carlos'); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog', { name: 'Invitación para Carlos' })).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(button(page, 'Anular Invitación para Carlos').first()).toBeVisible();
  await button(page, `Gestionar ${a.user}`).focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog', { name: a.user })).toBeVisible(); await page.keyboard.press('Escape'); await expect(button(page, `Gestionar ${a.user}`)).toBeFocused();
});
