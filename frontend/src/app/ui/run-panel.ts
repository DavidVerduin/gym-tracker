import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CARDIO, clock, flip, isOutside, PACE, type Cardio } from '@shared/src/cardio.js';
import type { Exercise } from '@shared/src/exercises.js';
import { Exercises } from '../core/exercises';
import { Run } from '../core/run';
import { Stopwatch } from '../core/stopwatch';
import { Icon } from './icon';
import { RouteMap } from './route-map';

const two = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), one = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Más despacio que esto no es un ritmo, es estar casi parado. */
const SLOWEST = 1800;

/** Correr al aire libre: el mapa ocupa el sitio de los ejercicios y debajo van los datos. Antes de empezar, dice si el GPS está listo y qué falta. */
@Component({
  selector: 'run-panel', imports: [Icon, RouteMap, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<route-map [follow]="true" [label]="'Mapa: ' + x().name" [spots]="r.spots()" [here]="r.here()" [marks]="r.marks()"/>
    <p class="told" role="status">@if (r.told(); as k) { <b>Kilómetro {{ k.n }} en {{ k.text }}</b> }</p>
    <section aria-label="La ruta"><header>@if (r.open()) { <h2>{{ x().name }}</h2> } @else { <label><span class="sr">Qué vas a hacer</span><select [value]="x().id" (change)="swap.emit($any($event.target).value)">@for (o of kinds(); track o.id) { <option [value]="o.id" [selected]="o.id === x().id">{{ o.name }}</option> }</select></label> }<button type="button" class="btn" (click)="list.emit()"><ui-icon name="list"/>Ejercicios</button></header>
      @if (need(); as n) { <div class="need" role="status"><p>{{ n.text }}</p><button type="button" class="btn" (click)="n.run()">{{ n.name }}</button></div> }
      @else if (!r.open()) { <p class="gps" role="status" [class.ok]="gps().ok"><i aria-hidden="true"></i>{{ gps().text }}</p> }
      @else if (lost()) { <p class="gps" role="status"><i aria-hidden="true"></i>Sin señal del GPS. Al volver, se une con una línea recta</p> }
      @if (r.open()) { <dl><div class="big"><dt class="sr">Distancia</dt><dd>{{ km() }} <small>km</small></dd></div><div class="up"><dt>Subida</dt><dd>{{ round(r.up()) }} m</dd></div>
        @for (n of nums(); track n.name) { <div><dt>{{ n.name }}</dt><dd>{{ n.text }}</dd></div> }</dl> }
      @else { @if (r.battery()) { <div class="need"><p>Este móvil puede cortar la grabación para ahorrar batería. En sus ajustes, entra en «Batería» y elige «Sin restricciones».</p><button type="button" class="btn" (click)="r.saver(true)">Abrir los ajustes</button><button type="button" class="btn" (click)="r.saver(false)">Ya está</button></div> }
        <div class="more"><a routerLink="/mapas">Guardar el mapa de la zona</a><button type="button" (click)="hand.emit()">Apuntarlo a mano</button></div> }
    </section>`,
  styles: `:host{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;overflow-y:auto} route-map{flex:1 0 190px} section{display:grid;gap:8px;padding:10px 16px 12px;background:var(--surface)}
    header{display:flex;align-items:center;gap:10px} h2,label{flex:1;min-width:0;font-size:1.25rem;overflow-wrap:anywhere} select{width:100%;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:inherit;font:700 1.125rem var(--display)} header .btn{flex:none;min-height:44px;padding:0 14px;background:var(--raised)}
    .told{position:absolute;z-index:3;top:66px;left:50%;translate:-50%;width:max-content;max-width:calc(100% - 24px)} .told b{display:block;padding:9px 18px;border-radius:99px;background:var(--text);color:var(--bg)}
    .gps{display:flex;align-items:center;gap:8px;font-weight:600} .gps i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--muted)} .gps.ok i{background:var(--ok)}
    .need{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;background:var(--raised)} .need p{flex:1 1 12rem;min-width:0;font-size:.9375rem} .need .btn{flex:none;min-height:44px;padding:0 14px;background:var(--surface)}
    dl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 8px} dt{color:var(--muted);font-size:.875rem} dd{margin:0;font:800 1.5rem/1.15 var(--display);font-variant-numeric:tabular-nums;overflow-wrap:anywhere} .big{grid-column:span 2} .big dd{font-size:3.125rem;line-height:1} .big small{font-size:1.25rem} .up{align-self:end;text-align:right}
    dl div{display:flex;flex-direction:column-reverse;justify-content:flex-end} .up{flex-direction:column!important}
    .more{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 16px} .more a,.more button{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;color:var(--accent);font-weight:600;text-decoration:none}`,
})
export class RunPanel {
  readonly r = inject(Run); private readonly clock = inject(Stopwatch); readonly x = input.required<Exercise>(); readonly round = Math.round;
  /** Ver los demás ejercicios, apuntarlo sin grabar o cambiar de ejercicio antes de empezar. */ readonly list = output(); readonly hand = output(); readonly swap = output<string>();
  private readonly all = inject(Exercises); readonly kinds = computed(() => { const l = this.all.all().filter((x) => isOutside(x.measure) && !x.archived), x = this.x(); return l.some((o) => o.id === x.id) ? l : [x, ...l]; });
  private readonly kind = computed(() => (this.r.open() ? this.r.state()!.kind : this.x().measure) as Cardio); private readonly pace = computed(() => CARDIO[this.kind()].pace);

  constructor() {
    // Los satélites tardan en aparecer: se buscan desde que se abre, para no perder los primeros metros.
    effect(() => { if (!this.r.open()) this.r.watch(true); }); inject(DestroyRef).onDestroy(() => this.r.watch(false));
  }
  readonly need = computed(() => {
    const s = this.r.state(), allow = () => void this.r.allow(); if (!s) return null;
    if (s.permission === 'prompt') return { text: 'Para dibujar la ruta hace falta tu ubicación. Solo se usa en esta pantalla y mientras grabas.', name: 'Permitir', run: allow };
    if (s.permission === 'approx') return { text: 'Android solo da tu zona aproximada. Para grabar la ruta hace falta la ubicación precisa.', name: 'Cambiarlo', run: allow };
    if (s.permission === 'denied') return { text: 'Sin permiso de ubicación no se puede grabar la ruta.', name: 'Abrir los ajustes', run: allow };
    return s.on ? null : { text: 'La ubicación del móvil está apagada.', name: 'Encenderla', run: () => this.r.settings() };
  });
  readonly gps = computed(() => {
    const p = this.r.state()?.place, m = Math.max(1, Math.round(p?.acc ?? 0)); if (!p) return { ok: false, text: 'Buscando el GPS…' };
    return p.acc <= 12 ? { ok: true, text: `GPS listo, con ${m} m de precisión` } : p.acc <= 35 ? { ok: true, text: `GPS listo, con poca señal: ${m} m de error` } : { ok: false, text: 'Buscando mejor señal…' };
  });
  /** Sin un sitio reciente mientras se corre: un túnel, o el móvil muy tapado. */
  readonly lost = computed(() => this.clock.running() && !this.r.state()?.place);
  readonly km = computed(() => two.format(Math.floor(this.r.dist() / 10) / 100));
  private rate(speed: number) { if (this.pace() === 'kmh') return one.format(speed / 1000); const s = speed ? flip(speed, 'km') : Infinity; return s > SLOWEST ? '–' : clock(s); }
  readonly nums = computed(() => {
    const now = this.r.speed(), mean = this.r.mean(), foot = this.pace() !== 'kmh', unit = foot ? PACE.km : PACE.kmh;
    return [{ name: `${unit} ahora`, text: this.rate(now) }, { name: `${unit} media`, text: this.rate(mean) }, foot ? { name: 'km/h', text: one.format(now / 1000) } : { name: 'Bajada', text: `${this.round(this.r.down())} m` }];
  });
}
