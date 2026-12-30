import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, Page } from '@playwright/test';

let n = 0;
/** Cuenta nueva en el servidor de la prueba, creada como lo haría su dueño: con la orden del servidor. */
export function newAccount() {
  const user = `prueba-${process.pid}-${++n}`, out = execFileSync('node', ['--disable-warning=ExperimentalWarning', '../backend/src/account.js', 'crear', user], { env: { ...process.env, DATA_DIR: '/tmp/gym-e2e' }, encoding: 'utf8' });
  return { user, password: /Contraseña: (.+)/.exec(out)![1] };
}
export async function login(page: Page, a: { user: string; password: string }) {
  await page.getByLabel('Usuario').fill(a.user); await page.getByLabel('Contraseña', { exact: true }).fill(a.password); await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}
export async function enter(page: Page, a = newAccount()) { await page.goto('/cuenta'); await login(page, a); await expect(page.getByText('Todo está subido')).toBeVisible(); return a; }
/** Espera a que el servidor lo tenga todo y vuelve a la sesión. */
export async function synced(page: Page) { await page.goto('/cuenta'); await expect(page.getByText('Todo está subido')).toBeVisible(); await page.goto('/'); }

type Change = import('@shared/client/engine.js').Change;
/** El motor de datos de la aplicación, servido tal cual, para apuntar cosas como si se hiciera desde otra pestaña del mismo navegador. */
export async function serveShared(page: Page) { await page.route('**/shared/**', (r) => r.fulfill({ contentType: 'text/javascript', body: readFileSync(`..${new URL(r.request().url()).pathname}`) })); }
export async function run(page: Page, changes: Change[]) {
  return page.evaluate(async (list) => {
    const { openEngine } = await import('/shared/client/engine.js' as string), e = await openEngine({ name: 'gym', channel: new BroadcastChannel('gym') });
    const r = await e.run(list); await new Promise((ok) => setTimeout(ok, 50)); e.close(); return r.created as string[];
  }, changes);
}
export const session = (name: string): Change => ({ do: 'create', entity: 'session', fields: { name, start: 1000, end: 2000 } });
/** Las sesiones que hay guardadas en este navegador. */
export const sessions = (page: Page) => page.evaluate(async () => {
  const { openEngine } = await import('/shared/client/engine.js' as string), e = await openEngine({ name: 'gym' }), l = e.all('session').map((x: { name: string }) => x.name).sort(); e.close(); return l as string[];
});
