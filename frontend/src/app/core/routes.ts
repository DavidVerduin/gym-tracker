import { Injectable, signal } from '@angular/core';
import { openDb, req } from '@shared/client/db.js';
import { decodeRoute, encodeRoute, type Route } from '@shared/src/route.js';

/** `text` es nulo si se ha borrado. `sent`: si el servidor ya lo sabe. */
interface Row { id: string; text: string | null; sent: boolean; at: number }
const NAME = 'gym-rutas';

/** Las rutas grabadas, aparte de los demás datos porque ocupan mucho más. Cada una se guarda con el identificador de la serie a la que pertenece. */
@Injectable({ providedIn: 'root' })
export class Routes {
  private db?: ReturnType<typeof openDb>; private readonly seen = new Map<string, Route | null>();
  /** Las que hay en este dispositivo. */
  readonly ids = signal<ReadonlySet<string>>(new Set()); readonly opened: Promise<void>;

  constructor() { this.opened = this.tx('readonly', (s) => req(s.getAll())).then((l) => this.ids.set(new Set((l as Row[]).filter((r) => r.text).map((r) => r.id)))).catch((e) => console.error('Rutas:', e)); }
  private tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => Promise<T>) { this.db ??= openDb(indexedDB, NAME, 1, (db) => { db.createObjectStore('routes', { keyPath: 'id' }); }); return this.db.then((d) => d.tx(['routes'], mode, (s) => fn(s['routes']))); }
  async get(id: string) {
    if (this.seen.has(id)) return this.seen.get(id)!; const row = await this.tx('readonly', (s) => req<Row | undefined>(s.get(id))), r = decodeRoute(row?.text); this.seen.set(id, r); return r;
  }
  async save(id: string, r: Route) { const row: Row = { id, text: encodeRoute(r), sent: false, at: Date.now() }; await this.tx('readwrite', (s) => req(s.put(row))); this.seen.set(id, r); this.ids.update((l) => new Set(l).add(id)); }
}
