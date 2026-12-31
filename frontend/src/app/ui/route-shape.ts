import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { bounds, routeLines, type Place } from '@shared/src/map.js';
import type { Spot } from '@shared/src/route.js';

const SIDE = 100, EDGE = 8;
/** El dibujo de una ruta, sin mapa debajo. Se ve al momento, sin red y sin tarjeta gráfica. */
@Component({
  selector: 'route-shape', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">@for (l of lines(); track $index) { <path [attr.d]="l.d" [class.gap]="l.gap"/> } @if (here(); as h) { <circle class="here" [attr.cx]="put()(h).x" [attr.cy]="put()(h).y" r="3"/> }</svg>`,
  styles: `:host{display:block} svg{display:block;width:100%;height:100%;overflow:visible} path{fill:none;stroke:var(--route,var(--accent));stroke-width:var(--width,2.5);stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke} .gap{stroke-dasharray:4 5;stroke-linecap:butt} .here{fill:var(--route,var(--accent));stroke:var(--surface);stroke-width:1}`,
})
export class RouteShape {
  readonly spots = input.required<Spot[]>(); readonly here = input<Place | null>(null);
  readonly put = computed(() => {
    const [w, s, e, n] = bounds([...this.spots(), ...(this.here() ? [this.here()!] : [])]) ?? [0, 0, 0, 0], k = Math.cos((((s + n) / 2) * Math.PI) / 180), size = Math.max((e - w) * k, n - s, 1e-4), scale = (SIDE - 2 * EDGE) / size;
    return (p: Place) => ({ x: +(SIDE / 2 + (p.lon - (w + e) / 2) * k * scale).toFixed(2), y: +(SIDE / 2 - (p.lat - (s + n) / 2) * scale).toFixed(2) });
  });
  readonly lines = computed(() => routeLines(this.spots(), null, this.here()).map((l) => ({ gap: l.properties['via'] === 'gap', d: 'M' + l.geometry.coordinates.map(([lon, lat]) => { const { x, y } = this.put()({ lon, lat }); return `${x} ${y}`; }).join('L') })));
}
