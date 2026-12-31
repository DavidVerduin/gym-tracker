import { computed, inject, Injectable, signal } from '@angular/core';
import { openEngine, type Change, type Engine } from '@shared/client/engine.js';
import { createScheduler } from '@shared/client/scheduler.js';
import { createSync, SyncError } from '@shared/client/sync.js';
import { isCatalog } from '@shared/src/schema.js';
import { Account, ApiError, deviceName, type Access } from './account';
import { Photos } from './photos';
import { Routes } from './routes';

/** `local`: sin cuenta, solo en este dispositivo. `login`: el servidor ya no reconoce a este dispositivo. `update`: esta app es demasiado antigua para el servidor. `wait`: es el servidor el que aún no la conoce. */
export type SyncState = 'local' | 'ok' | 'busy' | 'offline' | 'login' | 'update' | 'wait' | 'error';
const NAME = 'gym';

/** Puerta de la interfaz a los datos: señales para leer y `run` para cambiar. Nunca espera a la red. */
@Injectable({ providedIn: 'root' })
export class Data {
  private readonly account = inject(Account); private readonly photos = inject(Photos); private readonly routes = inject(Routes);
  private engine?: Engine; private opening?: Promise<void>; private scheduler?: ReturnType<typeof createScheduler>;
  private readonly tick = signal(0); private readonly net = signal<{ busy: boolean; error: any }>({ busy: false, error: null });

  /** Lo que hay de un tipo de dato, siempre al día. */
  list<T>(entity: string) { return computed(() => { this.tick(); return (this.engine?.all(entity) ?? []) as T[]; }); }
  /** Cuándo se cambió un dato por última vez, aquí o en otro dispositivo. */
  when(id: string, field: string) { this.tick(); return this.engine?.when(id, field) ?? 0; }
  /** Cuándo se borró un dato, o 0 si no se sabe que se haya borrado. */
  gone(id: string) { this.tick(); return this.engine?.gone(id) ?? 0; }
  /** Falso mientras se abre lo guardado: aún no se sabe si falta algo por subir. */
  readonly ready = signal(false);
  /** Cambios, fotos y rutas que el servidor aún no ha confirmado. */
  readonly pending = computed(() => { this.tick(); return (this.engine?.pending ?? 0) + this.photos.pending() + this.routes.pending(); });
  /** Cambios que el servidor no ha aceptado. */
  readonly rejected = computed(() => { this.tick(); return this.engine?.rejected ?? 0; });
  readonly state = computed<SyncState>(() => {
    const { busy, error } = this.net();
    if (!this.account.user()) return 'local';
    return error ? (({ 0: 'offline', 401: 'login', 412: 'wait', 426: 'update' } as Record<number, SyncState>)[error.status] ?? 'error') : busy ? 'busy' : 'ok';
  });

  open() {
    return (this.opening ??= (async () => {
      const engine = (this.engine = await openEngine({ name: NAME, channel: 'BroadcastChannel' in window ? new BroadcastChannel(NAME) : null }));
      engine.subscribe(() => this.tick.update((n) => n + 1)); this.tick.update((n) => n + 1);
      for (const e of ['online', 'offline', 'focus', 'pageshow']) addEventListener(e, () => this.sync());
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.sync(); });
      navigator.storage?.persist?.().catch(() => {}); // que el navegador no los borre para hacer sitio
      await Promise.all([this.photos.start(), this.routes.opened]); this.routes.changed = () => this.sync(); this.ready.set(true); this.sync(); setTimeout(() => void engine.pack().catch(() => {}), 8000); // si falla, la próxima vez abre más despacio y ya está
    })());
  }
  /** Sube y baja lo que haya, si hay cuenta. */
  sync() {
    const user = this.account.user(), engine = this.engine;
    if (!user || !engine) return;
    if (!this.scheduler) {
      let top: number | undefined; // el último cambio de las rutas que tiene el servidor: lo dice en cada respuesta
      const send = (body: unknown) => this.account.send('POST', '/sync', body).then((r) => { if (r.status === 200) top = r.body?.routes; return r; }).catch((e: ApiError) => { throw new SyncError(e.status, e.message); });
      const s = createSync({ engine, user: user.id, label: deviceName(), send, lock: (fn) => (navigator.locks ? (navigator.locks.request(`${NAME}-sync`, fn) as Promise<void>) : fn()) });
      // Mientras reintenta se sigue enseñando el último fallo: si no, el aviso parpadearía.
      this.scheduler = createScheduler({ sync: async () => { await s.sync(); await this.routes.push(top, (method, path, body) => this.account.send(method, path, body)); await this.photos.push([...engine.all('exercise').flatMap((x) => (x.photo ? [x.photo] : [])), ...engine.all('titem').map((x) => x.exercise).filter(isCatalog)]); }, onState: ({ busy, error }) => this.net.update((o) => ({ busy, error: busy ? o.error : error })) });
    }
    void this.scheduler.now();
  }
  async run(changes: Change[]) { await this.open(); const r = await this.engine!.run(changes); this.sync(); return r; }
  async undo(group: string) { const r = await this.engine!.undoGroup(group); this.sync(); if (r.clash.length) throw new Error('No se puede deshacer: ha cambiado después'); }
  problems() { return this.engine!.problems(); }
  dismiss(group: string) { return this.engine!.dismiss(group); }

  /** Entra en la cuenta que dé `join`. Lo apuntado sin cuenta se sube a ella. Si lo de aquí es de otra cuenta, `replace` decide si se borra. Falso si no se entra. Con `to`, al cambiar de cuenta se sigue en esa pantalla. */
  async enter(join: () => Promise<Access>, replace: (old: string, pending: number) => boolean, to?: string) {
    await this.open();
    const next = await join(), old = this.account.user(), other = !!old && old.id !== next.user.id;
    if (other && !replace(old.username, this.pending())) { await this.account.logout(next); this.sync(); return false; }
    if (other) return this.leave(next, to);
    this.account.keep(next); this.sync(); return true;
  }
  async logout() { await this.account.logout(); await this.leave(null); }
  /** Borra los datos de este dispositivo y vuelve a empezar, con otra cuenta o sin ninguna. */
  private async leave(next: Access | null, to?: string) { this.scheduler?.stop(); await this.engine?.destroy(); await this.photos.clear(); await this.routes.clear(); this.account.keep(next); if (to) location.replace(to); else location.reload(); return true; }
}
