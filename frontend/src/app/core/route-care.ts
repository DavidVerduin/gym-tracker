import { effect, inject, Injectable, untracked } from '@angular/core';
import { heightIn, heightsUrl, heightTiles, tileAt } from '@shared/src/map.js';
import { summary, withHeights } from '@shared/src/route.js';
import { reclimb } from '@shared/src/training.js';
import { Data } from './data';
import { Routes } from './routes';
import { Training } from './training';

/** Cuánto se espera para borrar la ruta de una serie borrada, por si se deshace, y cuántas piezas se piden a la vez. */
const CALM = 60_000, AT_ONCE = 4;

/** Cuida de las rutas guardadas: cambia la altura del GPS por la de un mapa y borra las de lo que se ha borrado. No hace falta para abrir la aplicación, así que se carga después. */
@Injectable({ providedIn: 'root' })
export class RouteCare {
  private readonly routes = inject(Routes); private readonly data = inject(Data); private readonly t = inject(Training);
  /** Las que ya se han intentado. Al volver la red se empieza otra vez. */
  private readonly tried = new Set<string>(); private last: Promise<unknown> = Promise.resolve(); private calm: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    addEventListener('online', () => { this.tried.clear(); this.fix(); });
    effect(() => { if (this.data.ready() && this.routes.rough().length) untracked(() => this.fix()); });
    effect(() => { if (this.data.ready() && this.lost().length) untracked(() => this.sweep()); });
  }
  /** Las rutas de una serie que ya no está. Si no se sabe que se haya borrado, no se tocan: puede que aún no haya llegado. */
  private lost() { return [...this.routes.ids()].filter((id) => this.data.gone(id)); }
  private sweep() { clearTimeout(this.calm); const left = Math.max(0, ...this.lost().map((id) => this.data.gone(id) + CALM - Date.now())); this.calm = setTimeout(async () => { for (const id of this.lost()) if (Date.now() - this.data.gone(id) >= CALM) await this.routes.remove(id); }, Math.min(CALM, left) + 50); }

  /** Van de una en una. */
  private fix() { for (const id of this.routes.rough()) if (!this.tried.has(id)) { this.tried.add(id); this.last = this.last.then(() => this.heights(id)).catch((e) => console.warn('Alturas:', (e as Error).message)); } }
  private async heights(id: string) {
    const r = await this.routes.get(id); if (r?.source !== 'gps') return; const { z, tiles } = heightTiles(r.spots), got = new Map<string, ImageData>(); let next = 0;
    await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (next < tiles.length) { const t = tiles[next++], i = await pixels(heightsUrl(t)); if (i) got.set(`${t.x}/${t.y}`, i); } }));
    const done = withHeights(r, r.spots.map((p) => { const { x, y } = tileAt(p, z), i = got.get(`${Math.floor(x)}/${Math.floor(y)}`); return i ? heightIn(i.data, i.width, p, z) : null; })); if (!done) return;
    // Primero lo apuntado: si la aplicación se cierra en medio, la próxima vez se repite y no cambia nada dos veces.
    await this.t.act(() => { const s = this.t.sets().find((x) => x.id === id), i = s && this.t.items().find((x) => x.id === s.item); return s && i ? reclimb(i, s, summary(r).up, summary(done).up) : []; });
    if (this.routes.ids().has(id)) await this.routes.save(id, done);
  }
}
/** Los puntos de una imagen, con sus números tal cual: cada color es una altura. Nulo si esa pieza no existe. */
async function pixels(url: string) {
  const r = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404 || r.status === 403) return null; if (!r.ok) throw new Error(String(r.status));
  const i = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
  const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(i, 0, 0); i.close(); return g.getImageData(0, 0, c.width, c.height);
}
