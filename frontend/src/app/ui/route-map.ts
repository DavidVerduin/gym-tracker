import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, untracked, viewChild } from '@angular/core';
import { bounds, heading, MAPS, mapStyle, OVERLAYS, routeLines, shown, type Base, type Place } from '@shared/src/map.js';
import { metres, type Spot } from '@shared/src/route.js';
import type * as Lib from 'maplibre-gl';
import { Look } from '../core/look';
import { Maps } from '../core/maps';
import { Icon } from './icon';
import { RouteShape } from './route-shape';

/** Un punto señalado: con texto (un kilómetro) o una punta de la ruta. */
export interface Mark extends Place { text?: string; end?: 'start' | 'finish' }
/** A cuánto se mira al correr, y cuánto más cerca con la vista inclinada. */
const NEAR = 16.2, TILT = 56, CLOSER = 0.7;
const flat = matchMedia('(prefers-reduced-motion:reduce)');

/**
 * El mapa. Con `follow` acompaña a quien corre, y si se arrastra deja de hacerlo hasta que se pide volver. Sin él, encaja la ruta entera o la parte elegida.
 * Si no se puede dibujar un mapa, enseña la ruta sola. Con la pantalla apagada no hace nada.
 */
@Component({
  selector: 'route-map', imports: [Icon, RouteShape], changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-view]': 'maps.view().base', '[attr.data-ready]': 'ready() || null', '[attr.data-at]': 'where()' },
  template: `<div #box class="box" [class.off]="plain()"></div>
    @if (plain()) { <route-shape role="img" [attr.aria-label]="label()" [spots]="spots()" [colors]="colors()" [pick]="pick()" [here]="here() ?? point()"/> }
    @else { <div class="tools"><div class="base" role="group" aria-label="Tipo de mapa">@for (b of bases; track b.id) { <button type="button" [attr.aria-pressed]="maps.view().base === b.id" (click)="maps.set({ base: b.id })">{{ b.name }}</button> }</div>
      <div class="side"><button type="button" class="round" aria-label="Vista 3D" [attr.aria-pressed]="maps.view().tilt" (click)="maps.set({ tilt: !maps.view().tilt })">3D</button>@if (away()) { <button type="button" class="round" [attr.aria-label]="follow() ? 'Volver a donde estoy' : 'Ver la ruta entera'" (click)="home()"><ui-icon [name]="follow() ? 'here' : 'fit'"/></button> }</div></div>
      <a class="credit" target="_blank" rel="noreferrer" [href]="source().link">{{ source().credit }}</a> }
    <p class="note" role="status">@if (plain()) { Este móvil no puede dibujar el mapa } @else if (maps.missing()) { Sin conexión: falta parte del mapa }</p>`,
  styles: `:host{--route:#d1370f;display:block;position:relative;overflow:hidden;background:var(--raised);isolation:isolate} :host-context(.dark){--route:#ff7a4d}
    .box{position:absolute;inset:0} .off{display:none} route-shape{position:absolute;inset:56px 12px calc(var(--note,0px) + 34px);--width:5}
    .tools{position:absolute;inset:10px 10px auto;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none} .tools button{pointer-events:auto} .side{display:grid;gap:8px}
    .base{display:flex;padding:3px;border-radius:99px;background:var(--surface);box-shadow:0 1px 6px #0004} .base button{min-height:44px;padding:4px 16px;border:0;border-radius:99px;background:none;font-weight:600} .base [aria-pressed=true]{background:var(--accent);color:var(--accent-ink)}
    .round{display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:var(--surface);box-shadow:0 1px 6px #0004;font-weight:700} .round[aria-pressed=true]{background:var(--accent);color:var(--accent-ink)}
    .credit{position:absolute;right:0;bottom:0;display:flex;align-items:center;min-height:24px;max-width:100%;padding:3px 8px;border-radius:10px 0 0;background:color-mix(in srgb,var(--surface) 88%,transparent);color:var(--text);font-size:.6875rem;line-height:1.2;text-decoration:none}
    .note{position:absolute;left:50%;bottom:var(--note,32px);translate:-50%;width:max-content;max-width:calc(100% - 24px)} .note:not(:empty){padding:6px 14px;border-radius:99px;background:var(--surface);font-size:.875rem;font-weight:600;box-shadow:0 1px 6px #0004}`,
})
export class RouteMap {
  readonly maps = inject(Maps); private readonly look = inject(Look); private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  readonly bases = (Object.keys(MAPS) as Base[]).map((id) => ({ id, name: MAPS[id].name })); readonly source = computed(() => MAPS[this.maps.view().base]);
  readonly spots = input<Spot[]>([]); /** Dónde se está ahora. */ readonly here = input<(Place & { head?: number | null }) | null>(null);
  readonly follow = input(false); readonly marks = input<Mark[]>([]); /** La parte de la ruta que se señala y se encaja. */ readonly pick = input<Spot[] | null>(null); /** Un sitio de la ruta, señalado sin moverse. */ readonly point = input<Place | null>(null);
  /** El color de cada paso, desde el punto anterior. */ readonly colors = input<string[] | null>(null); readonly label = input('Mapa');
  /** Sin tarjeta gráfica no hay mapa. */ readonly plain = signal(false);
  /** Si se ha movido a mano. */ readonly away = signal(false);
  /** Si ya no falta nada por dibujar. */ readonly ready = signal(false); readonly where = signal('');
  private map?: Lib.Map; private theme = ''; private zoom = NEAR; private head = 0; private gone = false;
  /** Cuántas veces se ha empezado a dibujar: al cambiar de tema hay que volver a poner la ruta. */
  private readonly drawn = signal(0); private readonly awake = signal(!document.hidden);

  constructor() {
    const see = () => this.awake.set(!document.hidden); document.addEventListener('visibilitychange', see);
    inject(DestroyRef).onDestroy(() => { document.removeEventListener('visibilitychange', see); this.gone = true; this.map?.remove(); });
    afterNextRender(() => void this.open());
    effect(() => { const t = this.look.theme(); if (this.map && t.id !== this.theme) untracked(() => { this.theme = t.id; this.map!.setStyle(mapStyle(t, this.maps.view()) as Lib.StyleSpecification, { diff: false }); }); });
    // Sobre la foto aérea la ruta lleva otros colores: los del tema no se distinguirían.
    effect(() => {
      const v = this.maps.view(); if (!this.on()) return;
      for (const l of (mapStyle(untracked(this.look.theme), v) as Lib.StyleSpecification).layers) { this.map!.setLayoutProperty(l.id, 'visibility', shown(l.id, v) ? 'visible' : 'none'); if ('source' in l && (OVERLAYS as readonly unknown[]).includes(l.source)) for (const [k, x] of Object.entries(l.paint ?? {})) if (k.endsWith('-color')) this.map!.setPaintProperty(l.id, k as never, x as never); }
    });
    effect(() => { const l = routeLines(this.spots(), this.colors(), this.follow() ? this.here() : null); if (this.on()) this.put('route', l); });
    // Con una parte elegida, lo demás se queda en segundo plano.
    effect(() => { const p = this.pick(), l = routeLines(p ?? []); if (!this.on()) return; this.put('pick', l); for (const id of ['route', 'route-edge']) this.map!.setPaintProperty(id, 'line-opacity', p ? 0.35 : 1); });
    effect(() => { const l = this.marks(); if (this.on()) this.put('marks', l.map(({ lat, lon, ...m }) => dot({ lat, lon }, m))); });
    effect(() => { const p = this.here() ?? this.point(); if (this.on()) this.put('here', p ? [dot(p)] : []); });
    effect(() => { this.here(); this.spots(); this.pick(); this.follow(); this.away(); this.maps.view(); if (this.on()) untracked(() => this.frame()); });
    // Lo que no llegó sin cobertura se vuelve a pedir al volver la red.
    effect(() => { const text = this.label(); if (this.on()) this.map!.getCanvas().setAttribute('aria-label', text); });
    const retry = () => { if (this.map && this.maps.missing()) for (const b of this.bases) this.map.refreshTiles(b.id); }; addEventListener('online', retry); inject(DestroyRef).onDestroy(() => removeEventListener('online', retry));
  }
  private on() { return this.drawn() > 0 && this.awake(); }
  private put(id: (typeof OVERLAYS)[number], features: unknown[]) { (this.map!.getSource(id) as Lib.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features } as never); }

  private async open() {
    try {
      const lib = await this.maps.lib(); if (this.gone) return; const start = this.start(), t = this.look.theme(); this.theme = t.id;
      const map = (this.map = new lib.Map({
        container: this.box().nativeElement, style: mapStyle(t, this.maps.view()) as Lib.StyleSpecification, center: [start.lon, start.lat], zoom: start.zoom, minZoom: 3, maxZoom: 19, maxPitch: 60, attributionControl: false, fadeDuration: 0,
        pixelRatio: Math.min(2, devicePixelRatio), dragRotate: false, pitchWithRotate: false, touchPitch: false, locale: { 'Map.Title': this.label() },
      }));
      map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation();
      map.on('style.load', () => this.drawn.update((n) => n + 1)); map.on('error', () => {}); // lo que no llega ya lo dice `missing`
      map.on('render', () => { if (this.ready()) this.ready.set(false); }); map.on('idle', () => this.ready.set(true));
      const left = () => this.away.set(true); map.on('dragstart', left); map.getCanvas().addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow')) left(); });
      map.on('zoomend', (e) => { if ((e as { originalEvent?: Event }).originalEvent) { this.zoom = map.getZoom() - (this.tilted() ? CLOSER : 0); if (!this.follow()) left(); } });
      map.on('moveend', () => { const c = map.getCenter(), zoom = map.getZoom(); this.where.set(`${c.lat.toFixed(5)},${c.lng.toFixed(5)},${zoom.toFixed(2)},${Math.round(map.getPitch())}`); this.maps.seen({ lat: c.lat, lon: c.lng, zoom }); });
    } catch (e) { console.warn('Sin mapa:', (e as Error).message); this.plain.set(true); }
  }
  /** Por dónde empezar, para no cruzar medio mundo al abrir. */
  private start() { const p = this.here() ?? this.spots()[0]; return p ? { lat: p.lat, lon: p.lon, zoom: this.zoom } : this.maps.last; }
  private tilted() { return this.maps.view().tilt; }
  centre(): Place | null { const c = this.map?.getCenter(); return c ? { lat: c.lat, lon: ((c.lng + 540) % 360) - 180 } : null; }
  go({ lat, lon }: Place) { this.map?.jumpTo({ center: [lon, lat], zoom: 14 }); this.box().nativeElement.scrollIntoView({ block: 'center' }); }
  /** El pueblo o barrio más cercano al centro, si el mapa de calle lo sabe. */
  near() {
    const c = this.centre(); if (!c || this.maps.view().base !== 'street') return ''; let best = '', far = 6000;
    for (const f of this.map!.querySourceFeatures('street', { sourceLayer: 'place' })) { if (f.geometry.type !== 'Point' || !/^(city|town|village|suburb|quarter|neighbourhood|hamlet)$/.test(String(f.properties['class']))) continue; const [lon, lat] = f.geometry.coordinates, m = metres(c, { lat, lon }), n = f.properties['name:es'] ?? f.properties['name']; if (n && m < far) { far = m; best = String(n); } }
    return best;
  }
  home() { this.zoom = NEAR; this.away.set(false); }

  /** Pone la cámara donde toca, si nadie la ha movido. */
  private frame() {
    const map = this.map!, tilt = this.tilted(), pitch = tilt ? TILT : 0, quick = flat.matches, h = this.box().nativeElement.clientHeight;
    if (this.follow()) {
      const p = this.here(); if (!p || this.away()) { if (map.getPitch() !== pitch) map.easeTo({ pitch, duration: quick ? 0 : 400 }); return; }
      const far = metres({ lat: map.getCenter().lat, lon: map.getCenter().lng }, p) > 2000; this.turn(p);
      map.easeTo({ center: [p.lon, p.lat], zoom: this.zoom + (tilt ? CLOSER : 0), pitch, bearing: tilt ? this.head : 0, offset: [0, tilt ? h * 0.16 : 0], duration: quick || far ? 0 : 900, easing: (x) => x }); return;
    }
    const all = this.pick() ?? this.spots(), b = bounds(all); if (!b) { map.easeTo({ pitch, duration: quick ? 0 : 400 }); return; } if (this.away()) { if (map.getPitch() !== pitch) map.easeTo({ pitch, duration: quick ? 0 : 400 }); return; }
    map.fitBounds(b, { padding: { top: 72, bottom: 44, left: 40, right: 40 }, maxZoom: 17, pitch, bearing: 0, duration: quick ? 0 : 500 });
  }
  /** Hacia dónde se va, según lo andado los últimos metros. Los giros pequeños no mueven el mapa. */
  private turn(p: Place & { head?: number | null }) {
    const l = this.spots(); let i = l.length - 1; while (i > 0 && metres(l[i], p) < 15) i--; const h = p.head ?? (l[i] && metres(l[i], p) >= 5 ? heading(l[i], p) : this.head);
    if (Math.abs(((h - this.head + 540) % 360) - 180) > 8) this.head = h;
  }
}
const dot = (p: Place, properties: object = {}) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } });
