import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { CARDIO, clock, flip, PACE, type Cardio } from '@shared/src/cardio.js';
import { ticks } from '@shared/src/progress.js';
import { at, profile, speedAt, type Route } from '@shared/src/route.js';

const one = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), H = 168, STEP = 100;
/** Metros de alto que se enseñan como poco: una ruta llana tiene que parecer llana. */
const LEAST = 30;

/** La altura a lo largo de la ruta. Se recorre con el dedo, el ratón o las flechas, y dice dónde fue, a qué ritmo se iba y a qué altura. */
@Component({
  selector: 'alt-profile', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p role="status">@if (on(); as o) { <b>Km {{ o.km }}</b> {{ o.about }} } @else { <span>Desliza el dedo para ver cada punto</span> }</p>
    <div #plot class="plot" tabindex="0" role="slider" aria-label="Recorrer la ruta" aria-valuemin="0" [attr.aria-valuemax]="end()" [attr.aria-valuenow]="d() ?? 0" [attr.aria-valuetext]="on() ? 'Kilómetro ' + on()!.km + ', ' + on()!.about : 'Al principio'" (keydown)="key($event)" (pointerdown)="find($event)" (pointermove)="($event.pointerType === 'mouse' || $event.buttons) && find($event)" (pointerleave)="$event.pointerType === 'mouse' && move(null)">
      <svg aria-hidden="true" [attr.viewBox]="'0 0 ' + width() + ' ' + height()" [style.height.px]="height()">@for (t of y(); track t.v) { <line class="grid" [attr.x1]="left()" [attr.x2]="width()" [attr.y1]="t.y" [attr.y2]="t.y"/><text [attr.x]="left() - 8" [attr.y]="t.y" dy=".35em" text-anchor="end">{{ t.v }}</text> }
        <path class="fill" [attr.d]="shape() + 'L' + width() + ' ' + (H - 6) + 'L' + left() + ' ' + (H - 6) + 'Z'"/><path class="line" [attr.d]="shape()"/>@for (t of x(); track t.k) { <text [attr.x]="t.x" [attr.y]="height() - 4" text-anchor="middle">{{ t.k }}</text> }
        @if (on(); as o) { <line class="cross" [attr.x1]="o.x" [attr.x2]="o.x" y1="4" [attr.y2]="H - 6"/><circle [attr.cx]="o.x" [attr.cy]="o.y" r="6"/> }</svg></div>`,
  styles: `:host{display:grid;gap:6px} p{min-height:1.5em;font-variant-numeric:tabular-nums} span{color:var(--muted)} .plot{touch-action:pan-y;border-radius:8px;cursor:crosshair} svg{display:block;width:100%;overflow:visible} text{fill:var(--muted);font:500 .8125rem var(--body);font-variant-numeric:tabular-nums}
    .grid{stroke:var(--line);stroke-width:1} .fill{fill:var(--accent);opacity:.16} .line{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round} .cross{stroke:var(--muted);stroke-width:1} circle{fill:var(--accent);stroke:var(--surface);stroke-width:2}`,
})
export class AltProfile {
  readonly route = input.required<Route>(); readonly kind = input.required<Cardio>(); /** El sitio que se mira. */ readonly spot = output<{ lat: number; lon: number } | null>();
  readonly H = H; readonly width = signal(320); readonly rem = signal(16); private readonly plot = viewChild.required<ElementRef<HTMLElement>>('plot'); readonly height = computed(() => H + this.rem() * 1.5);
  /** Metros desde la salida, o nada si no se está mirando. */ readonly d = signal<number | null>(null); readonly end = computed(() => Math.round(this.route().spots.at(-1)?.d ?? 0));
  private readonly points = computed(() => profile(this.route()));
  private readonly scale = computed(() => { const a = this.points().map((p) => p.alt), lo = Math.min(...a), hi = Math.max(...a), more = Math.max(0, LEAST - (hi - lo)) / 2; return ticks(lo - more, hi + more, 3, 10); });
  readonly left = computed(() => Math.max(...this.scale().map((v) => String(v).length)) * this.rem() * 0.5 + 12);
  private high(alt: number) { const l = this.scale(), a = l[0], b = l.at(-1)!; return 6 + ((H - 12) * (b - alt)) / (b - a); }
  private across(d: number) { return this.left() + ((this.width() - this.left()) * d) / (this.end() || 1); }
  readonly y = computed(() => this.scale().map((v) => ({ v, y: this.high(v) }))); readonly shape = computed(() => 'M' + this.points().map((p) => `${this.across(p.d).toFixed(1)} ${this.high(p.alt).toFixed(1)}`).join('L'));
  /** Los kilómetros que caben debajo, a pasos redondos. */
  readonly x = computed(() => { const n = Math.floor(this.end() / 1000), most = Math.max(2, Math.floor((this.width() - this.left()) / (this.rem() * 3))), by = [1, 2, 5, 10, 20, 50, 100].find((k) => n / k <= most) ?? 200; return Array.from({ length: Math.floor(n / by) }, (_, i) => ({ k: (i + 1) * by, x: Math.min(this.width() - this.rem() * 0.5, this.across((i + 1) * by * 1000)) })); });
  readonly on = computed(() => {
    const d = this.d(), r = this.route(); if (d === null) return null; const p = at(r, d), v = speedAt(r, d), pace = CARDIO[this.kind()].pace, rate = !v ? '' : pace === 'kmh' ? `${one.format(v / 1000)} ${PACE.kmh}` : `${clock(flip(v, 'km'))} ${PACE.km}`;
    return { km: one.format(d / 1000), about: [rate && `a ${rate}`, `${Math.round(p.alt)} m de altura`].filter(Boolean).join(', '), x: this.across(d), y: this.high(p.alt), lat: p.lat, lon: p.lon };
  });
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => { const e = this.plot().nativeElement, o = new ResizeObserver(() => { this.width.set(Math.max(200, e.clientWidth)); this.rem.set(parseFloat(getComputedStyle(document.documentElement).fontSize)); }); o.observe(e); destroy.onDestroy(() => o.disconnect()); });
  }
  move(d: number | null) { this.d.set(d === null ? null : Math.min(this.end(), Math.max(0, Math.round(d)))); const o = this.on(); this.spot.emit(o && { lat: o.lat, lon: o.lon }); }
  find(e: PointerEvent) { const r = this.plot().nativeElement.getBoundingClientRect(); this.move(((e.clientX - r.left - this.left()) / (this.width() - this.left())) * this.end()); }
  key(e: KeyboardEvent) {
    const d = this.d() ?? 0, to = ({ ArrowLeft: d - STEP, ArrowDown: d - STEP, ArrowRight: d + STEP, ArrowUp: d + STEP, PageDown: d - 1000, PageUp: d + 1000, Home: 0, End: this.end() } as Record<string, number>)[e.key]; if (to !== undefined) { e.preventDefault(); this.move(to); }
  }
}
