import { computed, effect, Injectable, signal } from '@angular/core';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { openDb, req } from '@shared/client/db.js';
import { randomId } from '@shared/client/engine.js';
import { isStreet, LIMITS, MAPS, STREET_INDEX, tileKey, tileUrl, zoneTiles, type Base, type Place, type Tile, type View } from '@shared/src/map.js';
import type * as Lib from 'maplibre-gl';

/** Un trozo de mapa guardado. `cut`: no cabía entero, y falta el detalle de lo más lejano. */
export interface Zone extends Place { id: string; base: Base; km: number; name: string; tiles: number; bytes: number; at: number; cut: boolean }
interface Row { key: string; data: ArrayBuffer }
const NAME = 'gym-mapas', KEY = 'gym.mapa', LAST = 'gym.mapa.sitio', TRIES = 3;
const HERE: Place & { zoom: number } = { lat: 40.2, lon: -3.7, zoom: 4.6 };
class Gone extends Error {}

/** Los mapas: qué vista se ha elegido, las piezas que se piden y las zonas guardadas para verlas sin cobertura. Se quedan en este dispositivo. */
@Injectable({ providedIn: 'root' })
export class Maps {
  private readonly native = Capacitor.isNativePlatform(); private db?: ReturnType<typeof openDb>; private loading?: Promise<typeof Lib>; private today?: Promise<string>; private stop?: AbortController;
  readonly view = signal<View>(this.stored());
  readonly zones = signal<Zone[]>([]);
  /** La zona que se está guardando, y cuánto lleva. */
  readonly saving = signal<{ base: Base; done: number; total: number } | null>(null);
  readonly percent = computed(() => { const s = this.saving(); return s ? Math.floor((100 * s.done) / s.total) : 0; });
  /** Si lo último que se pidió a la red no llegó: el mapa se ve a medias o no se ve. */
  readonly missing = signal(false);

  constructor() { effect(() => localStorage.setItem(KEY, JSON.stringify(this.view()))); this.list().catch(() => {}); }
  private stored(): View { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '{}'); return { base: v.base in MAPS ? v.base : 'street', tilt: v.tilt === true }; } catch { return { base: 'street', tilt: false }; } }
  set(v: Partial<View>) { this.view.update((o) => ({ ...o, ...v })); }
  /** Lo último que se miró, para no volver a empezar desde lejos. */
  get last(): Place & { zoom: number } { try { const p = JSON.parse(localStorage.getItem(LAST) ?? 'null'); return p && [p.lat, p.lon, p.zoom].every(Number.isFinite) ? p : HERE; } catch { return HERE; } }
  seen(p: Place & { zoom: number }) { localStorage.setItem(LAST, JSON.stringify(p)); }

  /** El dibujante de mapas pesa más que el resto de la aplicación: se carga la primera vez que hace falta. */
  lib() {
    return (this.loading ??= import('maplibre-gl').then((m) => {
      m.setWorkerUrl('/mapa/maplibre-gl-worker.mjs');
      m.addProtocol('gym', async ({ url }, abort) => { const [, base, z, x, y] = /^gym:\/\/(street|aerial)\/(\d+)\/(\d+)\/(\d+)$/.exec(url)!; return { data: await this.tile(base as Base, { z: +z, x: +x, y: +y }, abort.signal) }; });
      return m;
    }).catch((e) => { this.loading = undefined; throw e; }));
  }

  private tx<T>(mode: IDBTransactionMode, fn: (s: { tiles: IDBObjectStore; zones: IDBObjectStore }) => Promise<T>) {
    this.db ??= openDb(indexedDB, NAME, 1, (db) => { db.createObjectStore('tiles', { keyPath: 'key' }); db.createObjectStore('zones', { keyPath: 'id' }); });
    return this.db.then((d) => d.tx(['tiles', 'zones'], mode, fn as never) as Promise<T>);
  }
  private async list() { this.zones.set(((await this.tx('readonly', (s) => req(s.zones.getAll()))) as Zone[]).sort((a, b) => b.at - a.at)); }
  /** Una pieza: la guardada si está, y si no, la de la red. */
  private async tile(base: Base, t: Tile, signal: AbortSignal) {
    const kept = await this.tx('readonly', (s) => req<Row | undefined>(s.tiles.get(tileKey(base, t)))).catch(() => undefined); if (kept) return kept.data;
    try { const data = await this.fetch(base, t, signal); this.missing.set(false); return data; } catch (e) { if (!signal.aborted) this.missing.set(true); throw e; }
  }
  /** La dirección del mapa de calle cambia cada semana. */
  private index() { return (this.today ??= this.get(STREET_INDEX).then((b) => { const u = JSON.parse(new TextDecoder().decode(b)).tiles?.[0]; if (!isStreet(u)) throw new Error('El mapa de calle ha cambiado de sitio'); return u; }).catch((e) => { this.today = undefined; throw e; })); }
  private async fetch(base: Base, t: Tile, signal?: AbortSignal, bulk = false): Promise<ArrayBuffer> {
    const ask = async () => this.get(tileUrl(base, t, base === 'street' ? await this.index() : ''), signal, bulk);
    try { return await ask(); } catch (e) { if (!(e instanceof Gone) || base !== 'street') throw e; this.today = undefined; return ask(); } // ha salido otra versión con la aplicación abierta
  }
  /** Sin decir de qué página viene ni mandar nada más. Al guardar una zona, la APK dice qué aplicación es, como pide OpenFreeMap; un navegador no lo permite. */
  private async get(url: string, signal?: AbortSignal, bulk = false): Promise<ArrayBuffer> {
    if (bulk && this.native) {
      const r = await CapacitorHttp.request({ method: 'GET', url, responseType: 'arraybuffer', headers: { 'User-Agent': 'Ogagym' } }); signal?.throwIfAborted();
      if (r.status === 404) throw new Gone(); if (r.status !== 200) throw new Error(`Mapa: ${r.status}`); return Uint8Array.from(atob(r.data), (c) => c.charCodeAt(0)).buffer;
    }
    const r = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404) throw new Gone(); if (!r.ok) throw new Error(`Mapa: ${r.status}`); return r.arrayBuffer();
  }

  /** Guarda el mapa de los alrededores. Si se cancela o falla, no queda nada a medias. */
  async save(base: Base, at: Place, name: string) {
    if (this.saving()) return; const km = MAPS[base].km, tiles = zoneTiles(base, at, km), stop = (this.stop = new AbortController()), added: string[] = []; let next = 0, done = 0, bytes = 0, cut = false;
    this.saving.set({ base, done, total: tiles.length });
    const one = async () => {
      while (next < tiles.length && !cut) {
        const t = tiles[next++], key = tileKey(base, t); stop.signal.throwIfAborted();
        let data = (await this.tx('readonly', (s) => req<Row | undefined>(s.tiles.get(key))))?.data;
        if (!data) { data = await this.again(() => this.fetch(base, t, stop.signal, true), stop.signal); const row: Row = { key, data }; await this.tx('readwrite', (s) => req(s.tiles.put(row))); added.push(key); }
        bytes += data.byteLength; done++; if (bytes >= LIMITS.bytes) cut = true; this.saving.set({ base, done, total: tiles.length });
      }
    };
    const work = Array.from({ length: LIMITS.atOnce }, one);
    try {
      await Promise.all(work); const z: Zone = { id: randomId(), base, lat: at.lat, lon: at.lon, km, name, tiles: done, bytes, at: Date.now(), cut: cut && done < tiles.length };
      await this.tx('readwrite', (s) => req(s.zones.put(z))); await this.list();
    } catch (e) {
      const byHand = stop.signal.aborted; stop.abort(); await Promise.allSettled(work); await this.drop(added); if (byHand) return;
      throw new Error((e as Error).name === 'QuotaExceededError' ? 'No queda sitio en el móvil para guardar esta zona' : 'No se ha podido guardar el mapa. Comprueba la conexión y vuelve a intentarlo');
    } finally { this.saving.set(null); }
  }
  /** Una pieza que falla se vuelve a pedir, cada vez con más calma. */
  private async again<T>(f: () => Promise<T>, signal: AbortSignal) { for (let n = 1; ; n++) try { return await f(); } catch (e) { signal.throwIfAborted(); if (n === TRIES) throw e; await new Promise((r) => setTimeout(r, 400 * n)); } }
  cancel() { this.stop?.abort(); }
  /** Quita piezas, salvo las que también son de otra zona guardada. */
  private async drop(keys: string[]) {
    const used = new Set(((await this.tx('readonly', (s) => req(s.zones.getAll()))) as Zone[]).flatMap((z) => zoneTiles(z.base, z, z.km).map((t) => tileKey(z.base, t))));
    await this.tx('readwrite', async (s) => { await Promise.all(keys.filter((k) => !used.has(k)).map((k) => req(s.tiles.delete(k)))); });
  }
  async remove(z: Zone) { await this.tx('readwrite', (s) => req(s.zones.delete(z.id))); await this.drop(zoneTiles(z.base, z, z.km).map((t) => tileKey(z.base, t))); await this.list(); }
}
