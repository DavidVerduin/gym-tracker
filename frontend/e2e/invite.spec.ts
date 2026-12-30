import { expect, Page, test } from '@playwright/test';
import { enter, login, newAccount, newInvite, run, serveShared, session, sessions, sign } from './account';
import { a11y, bigText, errorsOf, fits, shot, uncut } from './helpers';
import { music, native, tell, timer } from './native';
import { card } from './session';

const PASS = 'tres gatos en bici';
let n = 0;
const someone = () => ({ user: `casa-${process.pid}-${++n}`, password: PASS });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const alert = (page: Page) => page.getByRole('alert');
const uploaded = (page: Page) => expect(page.getByText('Todo está subido')).toBeVisible();
const phone = (page: Page) => native(page, { Timer: timer, Music: music({ allowed: true, playing: false }), Link: {} });

test('T25-C1 · se elige entre entrar y crear una cuenta, y al crearla se sube lo apuntado sin ella', async ({ page, browser }, info) => {
  const errors = errorsOf(page), me = someone(); await serveShared(page); await page.goto('/'); await run(page, [session('Antes de la cuenta')]);
  await page.goto('/cuenta'); await expect(button(page, 'Ya tengo cuenta')).toHaveAttribute('aria-pressed', 'true'); await expect(button(page, 'Entrar')).toBeVisible();
  await button(page, 'Crear una cuenta').click(); await expect(page.getByRole('heading', { name: 'Crea tu cuenta' })).toBeVisible(); await shot(page, info, '160-crear');
  await sign(page, { ...me, code: newInvite() }); await expect(page.getByRole('heading', { name: `Hola, ${me.user}` })).toBeVisible(); await uploaded(page); await shot(page, info, '161-creada'); expect(await sessions(page)).toEqual(['Antes de la cuenta']);
  // Con esa cuenta se entra en otro dispositivo, y ahí está.
  const other = await (await browser.newContext()).newPage(); await serveShared(other); await enter(other, me); await expect.poll(() => sessions(other)).toEqual(['Antes de la cuenta']); await other.context().close(); expect(errors).toEqual([]);
});

test('T25-C2 · sin cuenta se entrena entero y nada pide registrarse', async ({ page }) => {
  const asked: string[] = []; page.on('request', (r) => { if (/\/api\/(auth|sync|admin)/.test(r.url())) asked.push(r.url()); });
  const calm = async () => { await expect(page.getByLabel('Usuario')).toHaveCount(0); await expect(page.getByText(/crear? (una|tu) cuenta|inicia sesión|vuelve a entrar/i)).toHaveCount(0); };
  await page.goto('/'); await calm(); await button(page, 'Empezar una sesión vacía').click(); await button(page, 'Añadir ejercicio').click();
  const picker = page.getByRole('dialog', { name: 'Añadir ejercicios' }); await picker.getByRole('searchbox').fill('plancha'); await picker.getByRole('listitem').first().getByRole('button').click(); await page.keyboard.press('Escape'); await calm();
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click(); for (const x of [1, 2, 3]) { await page.getByRole('button', { name: '+1 serie de Plancha' }).click(); await expect(card(page, 'Plancha')).toContainText(`${x} de 3`); await page.waitForTimeout(600); } await calm();
  await button(page, 'Terminar sesión').click(); await expect(page.getByRole('heading', { name: 'Resumen' })).toBeVisible(); await calm(); await button(page, 'Listo').click(); await page.reload(); await expect(page.getByRole('timer')).toBeVisible(); await calm();
  for (const l of ['Preparar', 'Progreso', 'Ajustes']) { const link = page.getByRole('link', { name: l, exact: true }); if (await link.count()) { await link.first().click(); await calm(); await page.goto('/'); } }
  expect(asked).toEqual([]);
});

test('T25-C3 · el enlace rellena el código, abierto o pegado, y el código no viaja en ninguna dirección', async ({ page, baseURL }, info) => {
  const urls: string[] = [], code = newInvite(); page.on('request', (r) => urls.push(r.url())); await page.goto(`/invitacion#${code}`);
  await expect(page.getByText('Te han invitado a Ogagym')).toBeVisible(); await expect(page.getByLabel('Código de la invitación')).toHaveCount(0); await shot(page, info, '162-invitacion'); expect(urls.filter((u) => u.includes(code))).toEqual([]);
  // Pegado entre más texto donde va el código, también con otra invitación ya abierta.
  const second = newInvite(), me = someone(); await page.goto('/cuenta'); await button(page, 'Crear una cuenta').click(); await page.getByLabel('Código de la invitación').fill(`Entra aquí: ${baseURL}/invitacion#${second} y listo`);
  await expect(page.getByText('Te han invitado a Ogagym')).toBeVisible(); await expect(page).toHaveURL(new RegExp(`/invitacion.*#${second}$`));
  await sign(page, me); await expect(page.getByText(`Hola, ${me.user}`)).toBeVisible(); await expect(page).toHaveURL(`${baseURL}/`); await page.goto('/cuenta'); await uploaded(page);
});

test('T25-C3 · en la app, el enlace trae también la dirección, y se puede escribir a mano', async ({ page, baseURL }, info) => {
  await phone(page); await serveShared(page); await page.goto('/cuenta'); const server = page.getByLabel('Dirección de tu servidor');
  // Pegado en la dirección.
  const pasted = newInvite(); await server.fill(`${baseURL}/invitacion#${pasted}`); await expect(page.getByText('Te han invitado a Ogagym')).toBeVisible(); await expect(server).toHaveValue(baseURL!); await expect(page.getByText('¿Tienes la aplicación?')).toHaveCount(0); await shot(page, info, '163-invitacion-app');
  // Abierto por Android, que avisa a la interfaz.
  const opened = newInvite(), me = someone(); await page.goto('/'); await tell(page, 'Link', { url: `ogagym://invitacion?servidor=${encodeURIComponent(baseURL!)}&codigo=${opened}` }); await expect(server).toHaveValue(baseURL!);
  await sign(page, me); await expect(page.getByText(`Hola, ${me.user}`)).toBeVisible(); await page.goto('/cuenta'); await uploaded(page); await expect(page.getByText(baseURL!)).toBeVisible();
});

test('T25-C3 · en la app, todo a mano', async ({ page, baseURL }) => {
  await phone(page); await page.goto('/cuenta'); await button(page, 'Crear una cuenta').click(); const me = someone(), code = newInvite();
  await page.getByLabel('Dirección de tu servidor').fill(new URL(baseURL!).host); await sign(page, { ...me, code: code.toLowerCase().replaceAll('-', ' ') }); await expect(page.getByRole('heading', { name: `Hola, ${me.user}` })).toBeVisible(); await uploaded(page);
});

test('T25-C3 · en el navegador de un Android, el enlace ofrece seguir en la app con todo puesto', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36' }), page = await context.newPage(), code = newInvite(); await page.goto(`${baseURL}/invitacion#${code}`);
  await expect(page.getByRole('link', { name: 'Abrir en la aplicación' })).toHaveAttribute('href', `ogagym://invitacion?servidor=${encodeURIComponent(baseURL!)}&codigo=${code}`); await expect(page.getByRole('link', { name: 'descárgala' })).toHaveAttribute('href', /gym-tracker\.apk$/); await shot(page, info, '164-abrir-en-la-app'); await context.close();
});

test('T25-C4 · cada problema se dice en su campo, sin borrar lo escrito', async ({ page }, info) => {
  const taken = newAccount(), code = newInvite(), me = someone(); await page.goto('/cuenta'); await button(page, 'Crear una cuenta').click();
  const field = { code: page.getByLabel('Código de la invitación'), user: page.getByLabel('Usuario'), pass: page.getByLabel(/^Contraseña/) };
  const fails = async (text: string | RegExp, where: keyof typeof field, kept: { code: string; user: string; password: string }) => {
    await sign(page, kept); await expect(alert(page)).toHaveText(text); await expect(field[where]).toHaveAttribute('aria-invalid', 'true'); await expect(field[where]).toBeFocused();
    await expect(field.code).toHaveValue(kept.code); await expect(field.user).toHaveValue(kept.user); await expect(field.pass).toHaveValue(kept.password);
  };
  await fails(/12 letras y números/, 'code', { ...me, code: 'ABCD' });
  await fails(/no vale/, 'code', { ...me, code: 'ABCD-EFGH-JKMN' });
  await fails(/3 a 30 letras/, 'user', { ...me, code, user: 'ñu' });
  await fails(/al menos 10/, 'pass', { ...me, code, password: 'corta' });
  await fails(/fácil de adivinar/, 'pass', { ...me, code, password: 'gimnasio2026' });
  await fails(/ya está cogido/, 'user', { ...me, code, user: taken.user }); await shot(page, info, '165-cogido');
  // El servidor no contesta: se dice, y al volver sirve lo mismo que ya estaba escrito.
  await page.route('**/api/auth/**', (r) => r.abort()); await sign(page, { user: me.user }); await expect(alert(page)).toContainText('No se llega al servidor'); await expect(field.pass).toHaveValue(PASS); await page.unroute('**/api/auth/**');
  await button(page, 'Crear cuenta').click(); await expect(page.getByRole('heading', { name: `Hola, ${me.user}` })).toBeVisible();
});

test('T25-C4 · un enlace gastado, caducado o a medias lo dice, y sin servidor deja volver a probar', async ({ page }, info) => {
  const code = newInvite(), me = someone(); await page.goto('/cuenta'); await button(page, 'Crear una cuenta').click(); await sign(page, { ...me, code }); await uploaded(page);
  for (const [bad, text] of [[code, /ya se haya usado/], [newInvite('', -1), /ha caducado|haya caducado/], ['ABCD', /le falta el código/]] as const) { await page.goto('/'); await page.goto(`/invitacion#${bad}`); await expect(page.getByRole('status').filter({ hasText: text })).toBeVisible(); await expect(page.getByLabel('Usuario')).toHaveCount(0); }
  await shot(page, info, '166-enlace-roto');
  await page.route('**/api/auth/invite', (r) => r.abort()); await page.goto('/'); await page.goto(`/invitacion#${newInvite()}`); await expect(page.getByText('No se llega al servidor')).toBeVisible(); await page.unroute('**/api/auth/invite'); await button(page, 'Volver a probar').click(); await expect(page.getByText('Te han invitado a Ogagym')).toBeVisible();
});

test('T25-C5 · con el enlace de contraseña nueva se pone otra y se entra, sin perder lo pendiente', async ({ page, browser }, info) => {
  const account = newAccount(); await serveShared(page); await enter(page, account); const other = await (await browser.newContext()).newPage(); await serveShared(other); await enter(other, account);
  await page.route('**/api/sync', (r) => r.abort()); await run(page, [session('Sin subir')]); const code = newInvite(account.user); let asked = 0; page.on('dialog', (d) => { asked++; void d.accept(); });
  await page.goto('/'); await page.goto(`/invitacion#${code}`); await expect(page.getByRole('heading', { name: 'Pon una contraseña nueva' })).toBeVisible(); await expect(page.getByLabel('Usuario')).toHaveValue(account.user); await expect(page.getByLabel('Usuario')).not.toBeEditable(); await shot(page, info, '167-clave-nueva');
  await page.getByLabel('Contraseña nueva').fill('corta'); await button(page, 'Guardar y entrar').click(); await expect(alert(page)).toHaveText(/al menos 10/);
  await page.getByLabel('Contraseña nueva').fill(PASS); await button(page, 'Guardar y entrar').click(); await expect(page.getByText('Contraseña cambiada')).toBeVisible(); expect(asked).toBe(0); expect(await sessions(page)).toEqual(['Sin subir']);
  // Al volver la red se sube, y el otro dispositivo lo recibe cuando entra con la contraseña nueva; con la de antes no puede.
  await page.unroute('**/api/sync'); await page.goto('/cuenta'); await uploaded(page); await other.goto('/cuenta'); await expect(other.getByRole('heading', { name: 'Vuelve a entrar' })).toBeVisible();
  await login(other, account); await expect(alert(other)).toHaveText('Usuario o contraseña incorrectos'); await login(other, { ...account, password: PASS }); await uploaded(other); await expect.poll(() => sessions(other)).toEqual(['Sin subir']); await other.context().close();
});

test('T25-C5 · un código de contraseña nueva escrito a mano lleva al sitio que toca, y si es de otra cuenta se pregunta antes', async ({ page }) => {
  const first = newAccount(), second = newAccount(); await serveShared(page); await page.goto('/cuenta'); await button(page, 'Crear una cuenta').click(); await sign(page, { code: newInvite(first.user), user: 'da igual', password: PASS }).catch(() => {});
  await sign(page, { user: 'da-igual' }); await expect(page.getByRole('heading', { name: 'Pon una contraseña nueva' })).toBeVisible(); await page.getByLabel('Contraseña nueva').fill(PASS); await button(page, 'Guardar y entrar').click(); await expect(page.getByText('Contraseña cambiada')).toBeVisible(); await run(page, [session('De la primera')]);
  const code = newInvite(second.user); let yes = false; const said: string[] = []; page.on('dialog', (d) => { said.push(d.message()); return yes ? d.accept() : d.dismiss(); });
  const go = async () => { await page.goto('/'); await page.goto(`/invitacion#${code}`); await page.getByLabel('Contraseña nueva').fill(PASS); await button(page, 'Guardar y entrar').click(); };
  // Al decir que no, ni se borra nada ni se gasta el enlace.
  await go(); await expect.poll(() => said.length).toBe(1); expect(said[0]).toContain(first.user); expect(await sessions(page)).toEqual(['De la primera']);
  yes = true; await go(); await expect(page).toHaveURL(/\/$/); await page.goto('/cuenta'); await expect(page.getByRole('heading', { name: `Hola, ${second.user}` })).toBeVisible(); expect(await sessions(page)).toEqual([]);
});

test('T25-C5 · si la cuenta se llama igual pero es de otro servidor, tampoco se borra nada sin preguntar', async ({ page }) => {
  const account = newAccount(); await serveShared(page); await enter(page, account); await run(page, [session('Mía')]); await page.goto('/'); await page.goto(`/invitacion#${newInvite(account.user)}`);
  await page.route('**/api/auth/reset', (r) => r.fulfill({ json: { user: { id: 'de-otro-servidor', username: account.user } } })); const said: string[] = []; page.on('dialog', (d) => { said.push(d.message()); void d.dismiss(); });
  await page.getByLabel('Contraseña nueva').fill(PASS); await button(page, 'Guardar y entrar').click(); await expect.poll(() => said.length).toBe(1); expect(said[0]).toContain('se borra de aquí'); expect(await sessions(page)).toEqual(['Mía']);
});

test('T25-C6 · cabe en un móvil pequeño y con la letra al doble, y se usa con el teclado', async ({ page }) => {
  const code = newInvite(), me = someone();
  await page.setViewportSize({ width: 320, height: 568 }); await phone(page);
  const views: [string, () => Promise<unknown>][] = [
    ['entrar', () => page.goto('/cuenta')], ['crear', async () => { await page.goto('/cuenta'); await button(page, 'Crear una cuenta').click(); await page.getByLabel('Dirección de tu servidor').fill(new URL(page.url()).host); await sign(page, { code: 'ABCD' }); await expect(alert(page)).toBeVisible(); }],
    ['invitación', async () => { await page.goto(`/invitacion?servidor=${encodeURIComponent(new URL(page.url()).origin)}#${code}`); await expect(page.getByText('Te han invitado')).toBeVisible(); }],
  ];
  for (const [name, open] of views) { await open(); await fits(page, name); await a11y(page, name); await uncut(page, name); await bigText(page); await fits(page, `${name}, letra al doble`); await uncut(page, `${name}, letra al doble`); }
  // Solo con el teclado, desde el primer campo.
  await page.reload(); await page.getByLabel('Usuario').focus(); await page.keyboard.type(me.user); await page.keyboard.press('Tab'); await page.keyboard.type(PASS); await page.keyboard.press('Enter'); await expect(page.getByText(`Hola, ${me.user}`)).toBeVisible();
});

test('T25-C6 · los gestores de contraseñas saben qué es cada campo', async ({ page }) => {
  const kinds = (...want: string[]) => expect.poll(() => page.locator('enter-form form').evaluate((f) => [...f.querySelectorAll('input')].map((i) => [i.name, i.type, i.autocomplete].join(' ')))).toEqual(want);
  await page.goto('/cuenta'); await kinds('user text username', 'password password current-password');
  await button(page, 'Crear una cuenta').click(); await kinds('code text off', 'user text username', 'password password new-password', 'see checkbox ');
  await page.getByLabel('Ver lo que escribo').check(); await expect(page.getByLabel(/^Contraseña/)).toHaveAttribute('type', 'text');
  await page.goto(`/invitacion#${newInvite(newAccount().user)}`); await expect(page.getByLabel('Contraseña nueva')).toBeVisible(); await kinds('user text username', 'password password new-password', 'see checkbox ');
});
