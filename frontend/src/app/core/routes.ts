import { computed, Injectable, signal } from '@angular/core';
import { openDb, req } from '@shared/client/db.js';
import { decodeRoute, encodeRoute, sourceOf, type Route, type Source } from '@shared/src/route.js';

/** `text` es nulo si se ha borrado. `sent`: si el servidor ya lo sabe. */
export interface Row { id: string; text: string | null; sent: boolean; at: number }
const NAME = 'gym-rutas';

/** Las rutas grabadas, aparte de los demás datos porque ocupan mucho más. Cada una se guarda con el identificador de la serie a la que pertenece. */
@Injectable({ providedIn: 'root' })
export class Routes {
  private db?: ReturnType<typeof openDb>; private readonly seen = new Map<string, Route | null>();
  /** Las que hay en este dispositivo, y de dónde sale la altura de cada una. */
  private readonly kept = signal<ReadonlyMap<string, Source | undefined>>(new Map()); readonly ids = computed<ReadonlySet<string>>(() => new Set(this.kept().keys())); readonly opened: Promise<void>;
  /** Las que tienen la altura del GPS, que falla por decenas de metros: se puede corregir con un mapa. */
  readonly rough = computed(() => [...this.kept()].flatMap(([id, s]) => (s === 'gps' ? [id] : [])));

  constructor() { this.opened = this.tx('readonly', (s) => req(s.getAll())).then((l) => this.kept.set(new Map((l as Row[]).flatMap((r) => (r.text ? [[r.id, sourceOf(r.text)] as const] : []))))).catch((e) => console.error('Rutas:', e)); }
  private tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => Promise<T>) { this.db ??= openDb(indexedDB, NAME, 1, (db) => { db.createObjectStore('routes', { keyPath: 'id' }); }); return this.db.then((d) => d.tx(['routes'], mode, (s) => fn(s['routes']))); }
  /** Guarda una fila y pone al día lo que se sabe de ella. */
  private async put(row: Row) { await this.tx('readwrite', (s) => req(s.put(row))); this.seen.delete(row.id); this.kept.update((l) => { const n = new Map(l); if (row.text) n.set(row.id, sourceOf(row.text)); else n.delete(row.id); return n; }); }
  async get(id: string) {
    if (this.seen.has(id)) return this.seen.get(id)!; const row = await this.tx('readonly', (s) => req<Row | undefined>(s.get(id))), r = decodeRoute(row?.text); this.seen.set(id, r); return r;
  }
  async save(id: string, r: Route) { await this.put({ id, text: encodeRoute(r), sent: false, at: Date.now() }); this.seen.set(id, r); }
  /** Deja constancia de que se ha borrado, para que se borre también en lo demás. Devuelve cómo deshacerlo. */
  async remove(id: string) {
    const row = await this.tx('readonly', (s) => req<Row | undefined>(s.get(id))); if (!row?.text) return null;
    await this.put({ id, text: null, sent: false, at: Date.now() }); return () => this.put({ ...row, sent: false, at: Date.now() });
  }
}
