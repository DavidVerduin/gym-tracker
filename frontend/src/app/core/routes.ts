import { computed, Injectable, signal, untracked } from '@angular/core';
import { req } from '@shared/client/db.js';
import { openRoutes, syncRoutes, type Light } from '@shared/client/routes.js';
import type { Track } from '@shared/src/cardio-progress.js';
import { decodeRoute, encodeRoute, fastest, type Route } from '@shared/src/route.js';

/** `SEEN`: hasta qué cambio del servidor se ha traído. */
const NAME = 'gym-rutas', SEEN = 'gym.rutas';
type Send = Parameters<typeof syncRoutes>[0]['send'];

/** Las rutas grabadas, aparte de los demás datos porque ocupan mucho más. Cada una se guarda con el identificador de la serie a la que pertenece. */
@Injectable({ providedIn: 'root' })
export class Routes {
  /** Las que ya se han leído enteras. */
  private readonly read = new Map<string, Route | null>(); private readonly tell = 'BroadcastChannel' in window ? new BroadcastChannel(NAME) : null;
  private readonly store = openRoutes(indexedDB, NAME, (l) => { this.show(l); this.tell?.postMessage(l); if (!l.sent) this.changed(); });
  private readonly kept = signal<ReadonlyMap<string, Light>>(new Map());
  readonly ids = computed<ReadonlySet<string>>(() => new Set([...this.kept()].flatMap(([id, k]) => (k.here ? [id] : [])))); readonly opened: Promise<void>;
  /** Las que tienen la altura del GPS, que falla por decenas de metros: se puede corregir con un mapa. */
  readonly rough = computed(() => [...this.kept()].flatMap(([id, k]) => (k.source === 'gps' ? [id] : [])));
  /** Las guardadas o borradas aquí que el servidor aún no sabe. */
  readonly pending = computed(() => [...this.kept().values()].filter((k) => !k.sent).length);
  /** Se llama cuando hay algo que subir. */
  changed: () => void = () => {};

  constructor() {
    this.opened = this.store.lights().then((l) => this.kept.set(new Map(l.map((x) => [x.id, x])))).catch((e) => console.error('Rutas:', e));
    this.tell?.addEventListener('message', (e) => this.show(e.data)); // otra pestaña la ha cambiado
  }
  private show(l: Light) { this.read.delete(l.id); this.kept.update((m) => new Map(m).set(l.id, l)); this.odd.update((m) => new Map([...m].filter(([k]) => !k.startsWith(`${l.id} `)))); }
  async get(id: string) { if (this.read.has(id)) return this.read.get(id)!; const r = decodeRoute((await this.store.get(id))?.text); this.read.set(id, r); return r; }
  async save(id: string, r: Route) { await this.store.write(id, encodeRoute(r)); this.read.set(id, r); }
  /** Cambia algo que no decide nadie, como la altura. Si mientras tanto se borra en otro dispositivo, sigue borrada. */
  async improve(id: string, r: Route) { await this.store.improve(id, encodeRoute(r)); }
  /** Deja constancia de que se ha borrado, para que se borre también en lo demás. Devuelve cómo deshacerlo. */
  async remove(id: string) { const row = await this.store.get(id); if (!row?.text) return null; await this.store.write(id, null); return () => this.store.write(id, row.text); }

  /** El dibujo de una ruta, si la hay. */
  shape(id: string) { return this.kept().get(id)?.brief?.shape ?? null; }
  /** Tiempos en distancias que no vienen en el resumen, como los 7 km de una meta. Se averiguan leyendo la ruta la primera vez que hacen falta. */
  private readonly odd = signal<ReadonlyMap<string, number | null>>(new Map()); private readonly asked = new Set<string>();
  /** Lo grabado de una serie, para sacar de ahí sus mejores tramos. */
  readonly track = (id: string): Track | null => { const b = this.kept().get(id)?.brief; return b ? { dist: b.dist, secs: b.secs, best: (dist) => b.fast[dist] ?? (dist > b.dist ? null : this.part(id, dist)) } : null; };
  private part(id: string, dist: number) {
    const key = `${id} ${dist}`, known = this.odd().get(key); if (known !== undefined) return known;
    if (!this.asked.has(key)) { this.asked.add(key); void untracked(() => this.store.get(id)).then((row) => { const r = decodeRoute(row?.text); this.odd.update((m) => new Map(m).set(key, r && fastest(r, dist))); }).finally(() => this.asked.delete(key)); } return null;
  }

  /** Sube lo pendiente y trae lo nuevo. `top` es el último cambio que dice tener el servidor. */
  async push(top: number | undefined, send: Send) { await this.opened; await syncRoutes({ store: this.store, top, send, seen: { get: () => Number(localStorage.getItem(SEEN) ?? 0), set: (n) => localStorage.setItem(SEEN, String(n)) } }); }
  async clear() { this.tell?.close(); await this.store.close(); await req(indexedDB.deleteDatabase(NAME)); localStorage.removeItem(SEEN); }
}
