import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { CARDIO, clock, flip, PACE, type Cardio } from '@shared/src/cardio.js';
import type { Split } from '@shared/src/route.js';

const one = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), two = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Lo que ocupa la barra más larga, en tanto por ciento, y desde qué diferencia con la media se llena: así una ruta pareja no parece desigual. */
const FULL = 48, WIDE = 0.06;

/** Cada kilómetro: a qué ritmo fue, cuánto se separa de la media y lo que se sube y se baja. Al tocar uno se ve en el mapa. */
@Component({
  selector: 'km-list', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (best(); as b) { <p class="muted">El más rápido fue el {{ b.n }}, {{ kmh() ? 'a' : 'en' }} {{ b.text }}.</p> }
    <div class="head" aria-hidden="true"><span>Km</span><span>{{ kmh() ? 'km/h' : 'Ritmo' }}</span><span class="ends"><i>lento</i><i>rápido</i></span><span class="hills">Desnivel</span></div>
    <ul>@for (k of rows(); track k.n) { <li><button type="button" [attr.aria-pressed]="pick() === $index" (click)="pick.set(pick() === $index ? null : $index)"><span class="sr">{{ k.said }}</span><b aria-hidden="true">{{ k.name }}</b><span aria-hidden="true">{{ k.text }}</span><span class="gauge" aria-hidden="true"><i [class.slow]="k.by < 0" [style.width.%]="k.wide"></i></span><small class="hills" aria-hidden="true">@if (hills()) { ↑{{ k.up }} ↓{{ k.down }} m } @else { – }</small></button></li> }</ul>`,
  styles: `:host{display:grid;gap:8px;container-type:inline-size} ul{list-style:none;padding:0;margin:0 -10px} .head,button{display:grid;grid-template-columns:minmax(2.1rem,auto) 3.4rem minmax(48px,1fr) minmax(5.2rem,auto);align-items:center;gap:8px} .head{color:var(--muted);font-size:.8125rem} .ends{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 6px} .ends i{font-style:normal}
    button{position:relative;width:100%;min-height:44px;padding:2px 10px;border:0;border-radius:12px;background:none;text-align:left;font-variant-numeric:tabular-nums} button[aria-pressed=true]{background:var(--raised)} .hills{text-align:right} small{color:var(--muted);font-size:.875rem} [aria-pressed=true] small{color:var(--text)}
    .gauge{position:relative;height:22px;background:linear-gradient(var(--line),var(--line)) 50%/2px 100% no-repeat} .gauge i{position:absolute;top:4px;left:calc(50% + 2px);height:14px;border-radius:0 4px 4px 0;background:var(--accent)} .gauge .slow{left:auto;right:calc(50% + 2px);border-radius:4px 0 0 4px;background:var(--muted)}
    /* Con el texto muy grande no caben las cuatro columnas: sin la barra, que ya va en palabras al leerlo, y el desnivel debajo. */
    @container (max-width:15.5rem){.head,button{grid-template-columns:auto minmax(0,1fr)} .gauge,.ends,.head .hills{display:none} .hills{grid-column:2;text-align:left}}`,
})
export class KmList {
  readonly splits = input.required<Split[]>(); readonly kind = input.required<Cardio>(); /** Metros por hora de media. */ readonly mean = input.required<number>(); /** Si se sabe la altura. */ readonly hills = input(true);
  /** El elegido. */ readonly pick = model<number | null>(null);
  readonly kmh = computed(() => CARDIO[this.kind()].pace === 'kmh');
  private rate(k: Split) { const v = k.secs > 0 ? (k.dist / k.secs) * 3600 : 0; return { v, text: this.kmh() ? one.format(v / 1000) : v ? clock(flip(v, 'km')) : '–' }; }
  readonly rows = computed(() => {
    const mean = this.mean(), l = this.splits().map((k, i) => ({ k, i, ...this.rate(k) })), off = l.map((x) => (mean ? x.v / mean - 1 : 0)), top = Math.max(WIDE, ...off.map(Math.abs));
    return l.map(({ k, i, text, v }, n) => {
      const name = k.whole ? String(i + 1) : two.format(k.dist / 1000), by = off[n], gap = Math.round(Math.abs(this.kmh() ? 0 : flip(v || 1, 'km') - flip(mean || 1, 'km'))), as = this.kmh() ? `${one.format(Math.abs(v - mean) / 1000)} km/h` : `${gap} segundo${gap === 1 ? '' : 's'}`;
      return { n: i, name, text, by, wide: (FULL * Math.abs(by)) / top, up: k.up, down: k.down, said: `${k.whole ? `Kilómetro ${i + 1}` : `Últimos ${Math.round(k.dist)} metros`}, a ${text} ${this.kmh() ? PACE.kmh : 'por kilómetro'}. ${Math.abs(by) < 0.003 ? 'Como la media' : `${as} más ${by > 0 ? 'rápido' : 'lento'} que la media`}.${this.hills() ? ` Sube ${k.up} metros y baja ${k.down}` : ''}` };
    });
  });
  /** Solo si hay de sobra para comparar. */
  readonly best = computed(() => { const l = this.splits().flatMap((k, i) => (k.whole ? [{ n: i + 1, ...this.rate(k) }] : [])); return l.length > 1 && new Set(l.map((x) => x.text)).size > 1 ? l.reduce((a, b) => (b.v > a.v ? b : a)) : null; });
}
