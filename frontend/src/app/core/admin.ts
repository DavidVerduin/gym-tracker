import { inject, Injectable, signal } from '@angular/core';
import { Account, ApiError } from './account';

export interface Person { id: string; username: string; admin: boolean; blocked: boolean; createdAt: number; devices: number; lastSeen: number | null; you: boolean }
/** Sin su código, que solo se enseña al crearla. Con `username`, es para que esa cuenta ponga otra contraseña. */
export interface Invite { id: string; note: string; createdAt: number; expiresAt: number; username: string | null }
export interface Fresh { id: string; code: string; expiresAt: number }

/** Las cuentas del servidor, para quien las administra. Hace falta conexión: aquí no se guarda nada. */
@Injectable({ providedIn: 'root' })
export class Admin {
  private readonly a = inject(Account);
  readonly people = signal<Person[] | null>(null); readonly invites = signal<Invite[]>([]);
  /** Pide la contraseña, si el servidor quiere volver a verla. La pone la pantalla que esté abierta. */
  ask: () => Promise<boolean> = async () => false;
  private async call<T>(method: string, path: string, body?: unknown, quiet = false): Promise<T> {
    const go = () => this.a.call<T>(method, `/admin${path}`, body);
    try { return await go(); } catch (e: any) {
      if (e.code === 'admin') await this.a.refresh().catch(() => {}); // ya no administra: la pantalla lo dice
      if (e.code !== 'confirm' || quiet) throw e;
      if (!(await this.ask())) throw new ApiError(403, 'Para seguir hace falta tu contraseña', 'cancel');
      return go();
    }
  }
  /** Lee las dos listas. `quiet`: si para eso hay que pedir la contraseña, lo deja estar. */
  async load(quiet = false) { const { accounts } = await this.call<{ accounts: Person[] }>('GET', '/accounts', undefined, quiet), { invites } = await this.call<{ invites: Invite[] }>('GET', '/invites', undefined, quiet); this.people.set(accounts); this.invites.set(invites); }
  change(id: string, what: { username?: string; admin?: boolean; blocked?: boolean }) { return this.after(this.call('PATCH', `/accounts/${id}`, what)); }
  remove(p: Person) { return this.after(this.call('POST', `/accounts/${p.id}/delete`, { username: p.username })); }
  password(id: string) { return this.after(this.call<Fresh>('POST', `/accounts/${id}/password`, {})); }
  invite(note: string, days: number) { return this.after(this.call<Fresh>('POST', '/invites', { note, days })); }
  cancel(id: string) { return this.after(this.call('DELETE', `/invites/${id}`)); }
  /** Hecho está aunque luego no se pueda leer la lista. */
  private async after<T>(done: Promise<T>) { const r = await done; await this.a.refresh().catch(() => {}); await this.load(true).catch(() => {}); return r; }
}
