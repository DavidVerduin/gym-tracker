import { inject, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import { openDb, req } from '@shared/client/db.js';
import { randomId } from '@shared/client/engine.js';
import { isCatalog } from '@shared/src/schema.js';
import { Account, ApiError } from './account';

interface Row { id: string; data: ArrayBuffer; sent: boolean }
const NAME = 'gym-fotos', NONE = 'gym.sin-foto', SIDE = 1000, AT_ONCE = 4;

/** Fotos de los ejercicios. Cada una se pide una vez y se queda en el dispositivo, para verla sin cobertura. */
@Injectable({ providedIn: 'root' })
export class Photos {
  private readonly account = inject(Account); private db?: ReturnType<typeof openDb>;
  private readonly urls = new Map<string, WritableSignal<string | null>>();
  /** Las del catálogo que el servidor no tiene: no se vuelven a pedir hasta abrir otra vez la aplicación. */
  private readonly missing = new Set<string>(); private readonly busy = new Set<string>(); private readonly queue: (() => Promise<void>)[] = []; private running = 0;
  /** Las que ya están en este dispositivo, y las que se sabe que no existen: esas se enseñan con el dibujo. */
  private readonly have = signal<ReadonlySet<string>>(new Set()); private readonly none = signal<ReadonlySet<string>>(new Set(JSON.parse(localStorage.getItem(NONE) ?? '[]')));
  /** Fotos propias que el servidor aún no ha confirmado. */
  readonly pending = signal(0);

  private open() { return (this.db ??= openDb(indexedDB, NAME, 1, (db) => { db.createObjectStore('photos', { keyPath: 'id' }); })); }
  private async tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => Promise<T>) { return (await this.open()).tx(['photos'], mode, (s) => fn(s['photos'])); }
  private read(id: string) { return this.tx('readonly', (s) => req<Row | undefined>(s.get(id))); }
  private async save(r: Row) { await this.tx('readwrite', (s) => req(s.put(r))); if (!this.have().has(r.id)) this.have.update((l) => new Set(l).add(r.id)); this.exists(r.id, true); }
  private exists(id: string, yes: boolean) { if (this.none().has(id) !== yes) return; const l = new Set(this.none()); if (yes) l.delete(id); else l.add(id); this.none.set(l); localStorage.setItem(NONE, JSON.stringify([...l])); }
  /** Recorre todas de una en una: juntas ocuparían demasiada memoria. */
  private async unsent() { return this.tx('readonly', async (s) => { const out: string[] = [], r = s.openCursor(); for (let c = await req(r); c; c = await req(r)) { if (!(c.value as Row).sent) out.push(c.value.id); c.continue(); } return out; }); }
  async start() { this.have.set(new Set((await this.tx('readonly', (s) => req(s.getAllKeys()))) as string[])); this.pending.set((await this.unsent()).length); }
  /** Cuántas de estas ya están aquí, sin contar las que no existen. Nulo sin cuenta: no hay de dónde traerlas. */
  count(ids: string[]) { if (!this.account.user()) return null; const l = ids.filter((id) => !this.none().has(id)); return { have: l.filter((id) => this.have().has(id)).length, total: l.length }; }

  /** Dirección para enseñarla, o nulo mientras no esté. */
  url(id: string): Signal<string | null> {
    let s = this.urls.get(id);
    if (!s) { this.urls.set(id, (s = signal<string | null>(null))); void this.show(id); }
    return s;
  }
  private async show(id: string) {
    const row = await this.read(id).catch(() => undefined);
    if (row) this.urls.get(id)?.set(URL.createObjectURL(new Blob([row.data], { type: 'image/jpeg' }))); else this.pull([id]);
  }
  /** Descarga las que falten, de pocas en pocas. */
  pull(ids: string[]) {
    if (!this.account.user()) return;
    for (const id of ids) {
      if (this.missing.has(id) || this.busy.has(id) || (this.have().has(id) && !this.urls.has(id))) continue;
      this.busy.add(id);
      this.queue.push(async () => {
        try {
          if (await this.read(id)) return;
          const data = await this.account.photo(id);
          if (data) { await this.save({ id, data, sent: true }); if (this.urls.has(id)) await this.show(id); } else if (isCatalog(id)) { this.missing.add(id); this.exists(id, false); }
        } catch { /* sin conexión: se vuelve a pedir tras la próxima sincronización */ } finally { this.busy.delete(id); }
      });
    }
    while (this.running < AT_ONCE && this.queue.length) void this.work();
  }
  private async work() { this.running++; for (let f = this.queue.shift(); f; f = this.queue.shift()) await f(); this.running--; }

  /** Guarda una foto hecha con el móvil, reducida para que ocupe poco. Devuelve su identificador. */
  async add(file: Blob) {
    const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Ese fichero no es una foto que se pueda abrir'); });
    const k = Math.min(1, SIDE / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); img.close();
    const small = await new Promise<Blob>((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('No se ha podido guardar la foto'))), 'image/jpeg', 0.8)), id = randomId();
    await this.save({ id, data: await small.arrayBuffer(), sent: false }); this.pending.update((n) => n + 1); return id;
  }
  /** Sube las propias que falten y vuelve a pedir las que no se pudieron traer. */
  async push(own: string[]) {
    for (const id of await this.unsent()) {
      const row = (await this.read(id))!, r = await this.account.send('PUT', `/photos/${id}`, { data: base64(row.data) });
      if (r.status === 401 || r.status >= 500) throw new ApiError(r.status, r.body?.error ?? 'No se ha podido subir una foto');
      if (r.status !== 200) console.warn('Foto rechazada:', r.body?.error); // insistir no serviría de nada
      await this.save({ ...row, sent: true }); this.pending.update((n) => n - 1);
    }
    this.pull([...own, ...[...this.urls].filter(([, s]) => !s()).map(([id]) => id)]);
  }
  async clear() { (await this.db)?.close(); await req(indexedDB.deleteDatabase(NAME)); localStorage.removeItem(NONE); }
}
function base64(b: ArrayBuffer) { let t = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); }
