import { computed, Injectable, signal } from '@angular/core';
import { req } from '@shared/client/db.js';
import { openRoutes, syncRoutes, type Row } from '@shared/client/routes.js';
import { decodeRoute, encodeRoute, sourceOf, type Route, type Source } from '@shared/src/route.js';

/** `SEEN`: hasta qué cambio del servidor se ha traído. */
const NAME = 'gym-rutas', SEEN = 'gym.rutas';
type Send = Parameters<typeof syncRoutes>[0]['send'];

/** Las rutas grabadas, aparte de los demás datos porque ocupan mucho más. Cada una se guarda con el identificador de la serie a la que pertenece. */
@Injectable({ providedIn: 'root' })
export class Routes {
  /** Las que ya se han leído. */
  private readonly read = new Map<string, Route | null>(); private readonly tell = 'BroadcastChannel' in window ? new BroadcastChannel(NAME) : null;
  private readonly store = openRoutes(indexedDB, NAME, (row) => { this.show(row); this.tell?.postMessage(row.id); if (!row.sent) this.changed(); });
  /** Lo que se sabe de cada una sin leerla: si está o se ha borrado, de dónde sale su altura y si el servidor ya lo sabe. */
  private readonly kept = signal<ReadonlyMap<string, { here: boolean; source?: Source; sent: boolean }>>(new Map());
  readonly ids = computed<ReadonlySet<string>>(() => new Set([...this.kept()].flatMap(([id, k]) => (k.here ? [id] : [])))); readonly opened: Promise<void>;
  /** Las que tienen la altura del GPS, que falla por decenas de metros: se puede corregir con un mapa. */
  readonly rough = computed(() => [...this.kept()].flatMap(([id, k]) => (k.source === 'gps' ? [id] : [])));
  /** Las guardadas o borradas aquí que el servidor aún no sabe. */
  readonly pending = computed(() => [...this.kept().values()].filter((k) => !k.sent).length);
  /** Se llama cuando hay algo que subir. */
  changed: () => void = () => {};

  constructor() {
    this.opened = this.store.rows().then((l) => this.kept.set(new Map(l.map((r) => [r.id, know(r)])))).catch((e) => console.error('Rutas:', e));
    this.tell?.addEventListener('message', async (e) => { const row = await this.store.get(e.data); if (row) this.show(row); }); // otra pestaña la ha cambiado
  }
  private show(row: Row) { this.read.delete(row.id); this.kept.update((l) => new Map(l).set(row.id, know(row))); }
  async get(id: string) { if (this.read.has(id)) return this.read.get(id)!; const r = decodeRoute((await this.store.get(id))?.text); this.read.set(id, r); return r; }
  async save(id: string, r: Route) { await this.store.write(id, encodeRoute(r)); this.read.set(id, r); }
  /** Cambia algo que no decide nadie, como la altura. Si mientras tanto se borra en otro dispositivo, sigue borrada. */
  async improve(id: string, r: Route) { await this.store.improve(id, encodeRoute(r)); }
  /** Deja constancia de que se ha borrado, para que se borre también en lo demás. Devuelve cómo deshacerlo. */
  async remove(id: string) { const row = await this.store.get(id); if (!row?.text) return null; await this.store.write(id, null); return () => this.store.write(id, row.text); }

  /** Sube lo pendiente y trae lo nuevo. `top` es el último cambio que dice tener el servidor. */
  async push(top: number | undefined, send: Send) { await this.opened; await syncRoutes({ store: this.store, top, send, seen: { get: () => Number(localStorage.getItem(SEEN) ?? 0), set: (n) => localStorage.setItem(SEEN, String(n)) } }); }
  async clear() { this.tell?.close(); await this.store.close(); await req(indexedDB.deleteDatabase(NAME)); localStorage.removeItem(SEEN); }
}
const know = (r: Row) => ({ here: !!r.text, source: r.text ? sourceOf(r.text) : undefined, sent: r.sent });
