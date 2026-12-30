import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { ticks } from '@shared/src/progress.js';

export interface Dot { id: string; at: number; value: number; note?: string }
const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }), near = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }), far = new Intl.DateTimeFormat('es-ES', { month: 'short', year: 'numeric' }), H = 220;
/** Una línea en el tiempo, con un punto por sesión. Arriba dice el valor del punto elegido, que es el último mientras no se toque: se recorre con el dedo, el ratón o las flechas. */
@Component({
  selector: 'line-chart', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p><b>{{ text()(on().value) }}</b> <span>{{ about(on()) }}</span></p>
    <div #plot class="plot" tabindex="0" role="slider" [attr.aria-label]="label()" aria-valuemin="1" [attr.aria-valuemax]="points().length" [attr.aria-valuenow]="at() + 1" [attr.aria-valuetext]="date(on()) + ': ' + text()(on().value) + (on().note ? ', ' + on().note : '')" (keydown)="key($event)" (pointerdown)="find($event)" (pointermove)="find($event)" (pointerleave)="$event.pointerType === 'mouse' && at.set(points().length - 1)">
      <svg aria-hidden="true" [attr.viewBox]="'0 0 ' + width() + ' ' + height()" [style.height.px]="height()">@for (t of y(); track t.v) { <line class="grid" [attr.x1]="left()" [attr.x2]="width()" [attr.y1]="t.y" [attr.y2]="t.y"/><text [attr.x]="left() - 8" [attr.y]="t.y" dy=".35em" text-anchor="end">{{ t.text }}</text> }
        @for (t of x(); track t.x) { <text [attr.x]="t.x" [attr.y]="height() - 4" [attr.text-anchor]="t.anchor">{{ t.text }}</text> }
        @if (target(); as g) { <line class="goal" [attr.x1]="left()" [attr.x2]="width()" [attr.y1]="g.y" [attr.y2]="g.y"/><text class="name" [attr.x]="left() + 4" [attr.y]="g.y + (g.y < 40 ? rem() : -6)">{{ g.text }}</text> }
        <line class="cross" [attr.x1]="spots()[at()].x" [attr.x2]="spots()[at()].x" y1="6" [attr.y2]="H - 6"/><polyline [attr.points]="line()"/>
        @if (roomy()) { @for (s of spots(); track s.id) { <circle [attr.cx]="s.x" [attr.cy]="s.y" r="4"/> } }<circle [attr.cx]="spots()[at()].x" [attr.cy]="spots()[at()].y" r="6"/></svg></div>`,
  styles: `:host{display:grid;gap:8px} p{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px} b{font:700 1.75rem/1.2 var(--display)} span{color:var(--muted)} .plot{touch-action:pan-y;border-radius:8px;cursor:crosshair} svg{display:block;width:100%;overflow:visible} text{fill:var(--muted);font:500 .8125rem var(--body);font-variant-numeric:tabular-nums}
    .grid{stroke:var(--line);stroke-width:1} .cross{stroke:var(--muted);stroke-width:1} .goal{stroke:var(--muted);stroke-width:1.5;stroke-dasharray:6 4} .name{fill:var(--text);font-weight:600;paint-order:stroke;stroke:var(--surface);stroke-width:4;stroke-linejoin:round} polyline{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round} circle{fill:var(--accent);stroke:var(--surface);stroke-width:2}`,
})
export class LineChart {
  readonly points = input.required<Dot[]>(); readonly label = input.required<string>(); /** El valor entero, con su unidad. */ readonly text = input.required<(v: number) => string>(); /** El valor en el eje, sin unidad. */ readonly short = input.required<(v: number) => string>(); /** Una meta, que se señala con una línea a trazos. */ readonly goal = input<{ value: number; text: string } | null>(null); /** Cuánto vale una unidad de las que se enseñan: los pesos van en gramos. */ readonly unit = input(1); /** El paso más pequeño del eje, en esas unidades. */ readonly least = input(1); /** Cuanto menos, mejor: lo pequeño va arriba, como en los ritmos. */ readonly down = input(false);
  readonly H = H; readonly width = signal(320); readonly rem = signal(16); private readonly plot = viewChild.required<ElementRef<HTMLElement>>('plot');
  readonly at = linkedSignal(() => this.points().length - 1); readonly on = computed(() => this.points()[this.at()]); readonly height = computed(() => H + this.rem() * 1.6);
  private readonly scale = computed(() => { const g = this.goal(), v = [...this.points().map((p) => p.value), ...(g ? [g.value] : [])].map((n) => n / this.unit()); return ticks(Math.min(...v), Math.max(...v), 4, this.least()); });
  /** A qué altura va un valor, ya en las unidades del eje. */
  private readonly high = computed(() => { const l = this.scale(), a = l[0], b = l.at(-1)!, down = this.down(); return (v: number) => 10 + ((H - 20) * (down ? v - a : b - v)) / (b - a); });
  /** El hueco de la izquierda depende de lo que ocupen los números, también con el texto ampliado. */
  readonly left = computed(() => Math.max(...this.scale().map((v) => this.short()(v * this.unit()).length)) * this.rem() * 0.5 + 12);
  readonly y = computed(() => { return this.scale().map((v) => ({ v, y: this.high()(v), text: this.short()(v * this.unit()) })); });
  readonly spots = computed(() => {
    const p = this.points(), a = p[0].at, b = p.at(-1)!.at, from = this.left() + 8, to = this.width() - 8;
    return p.map((d) => ({ id: d.id, x: b > a ? from + ((to - from) * (d.at - a)) / (b - a) : (from + to) / 2, y: this.high()(d.value / this.unit()) }));
  });
  readonly target = computed(() => { const g = this.goal(); return g && { text: g.text, y: this.high()(g.value / this.unit()) }; });
  readonly line = computed(() => this.spots().map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(' ')); readonly roomy = computed(() => (this.width() - this.left()) / this.points().length > 14);
  /** Fechas repartidas por igual, tantas como quepan. */
  readonly x = computed(() => {
    const p = this.points(), a = p[0].at, b = p.at(-1)!.at, l = this.spots(), from = l[0].x, to = l.at(-1)!.x; if (b === a) return [{ x: from, text: near.format(a), anchor: 'middle' }];
    const f = b - a > 300 * 86_400_000 ? far : near, n = Math.max(2, Math.min(4, Math.floor((to - from) / (this.rem() * 6)))); return Array.from({ length: n }, (_, i) => ({ x: from + ((to - from) * i) / (n - 1), text: f.format(a + ((b - a) * i) / (n - 1)), anchor: i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' })).filter((t, i, all) => t.text !== all[i - 1]?.text);
  });
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => { const e = this.plot().nativeElement, o = new ResizeObserver(() => { this.width.set(Math.max(200, e.clientWidth)); this.rem.set(parseFloat(getComputedStyle(document.documentElement).fontSize)); }); o.observe(e); destroy.onDestroy(() => o.disconnect()); });
  }
  date(p: Dot) { return day.format(p.at); }
  about(p: Dot) { return [p.note, this.date(p)].filter(Boolean).join(' · '); }
  /** Basta con acertar en la fecha, no en la línea. */
  find(e: PointerEvent) { const r = this.plot().nativeElement.getBoundingClientRect(), x = e.clientX - r.left, l = this.spots(); let best = 0; for (let i = 1; i < l.length; i++) if (Math.abs(l[i].x - x) < Math.abs(l[best].x - x)) best = i; this.at.set(best); }
  key(e: KeyboardEvent) {
    const n = this.points().length - 1, to = ({ ArrowLeft: this.at() - 1, ArrowDown: this.at() - 1, ArrowRight: this.at() + 1, ArrowUp: this.at() + 1, PageDown: this.at() - 10, PageUp: this.at() + 10, Home: 0, End: n } as Record<string, number>)[e.key];
    if (to !== undefined) { e.preventDefault(); this.at.set(Math.min(n, Math.max(0, to))); }
  }
}
