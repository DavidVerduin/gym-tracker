import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CARDIO, clock, decodeLegs, flip, isCardio, PACE, type Cardio } from '@shared/src/cardio.js';
import { toneColor } from '@shared/src/map.js';
import { at, splits, summary, tones, TONES, type Spot } from '@shared/src/route.js';
import { spoken } from '@shared/src/when.js';
import { Data } from '../core/data';
import { Goals } from '../core/goals';
import { RouteCare } from '../core/route-care';
import { Routes } from '../core/routes';
import { Toast } from '../core/toast';
import { Training } from '../core/training';
import { AltProfile } from '../ui/alt-profile';
import { Back } from '../ui/back';
import { Icon } from '../ui/icon';
import { KmList } from '../ui/km-list';
import { RouteMap, type Mark } from '../ui/route-map';

const one = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), two = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const COLORS = Array.from({ length: TONES }, (_, i) => toneColor(i / (TONES - 1)));

/** Una ruta grabada: por dónde fue y con qué ritmo, los datos de siempre, cada kilómetro y el perfil. Las cuentas son las mismas que en marcha. */
@Component({
  selector: 'page-route', imports: [AltProfile, Back, Icon, KmList, RouteMap, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back [to]="back()"/><h1>{{ name() }}</h1>@if (r()) { <button type="button" class="btn icon" aria-label="Borrar la ruta" (click)="remove()"><ui-icon name="trash"/></button> }</header>
    <main class="page">@if (r(); as r) {
      <div class="map"><route-map label="Mapa de la ruta" [spots]="r.spots" [colors]="colors()" [marks]="marks()" [pick]="part()" [point]="point()"/><p class="key" aria-hidden="true">Lento<i [style.background-image]="ramp"></i>Rápido</p></div>
      @if (met().length) { <section class="panel met" aria-labelledby="met"><h2 id="met">{{ met().length === 1 ? '¡Meta conseguida!' : '¡Metas conseguidas!' }}</h2><ul>@for (v of met(); track v.goal.id) { <li><ui-icon name="check"/><b>{{ v.text }}</b></li> }</ul></section> }
      <section class="panel" aria-label="La ruta"><p class="muted">{{ when() }}</p><dl>@for (n of nums(); track n.name) { <div><dt>{{ n.name }}</dt><dd>{{ n.text }}</dd></div> }</dl>
        @if (r.source === 'gps') { <p class="muted" role="status">El desnivel es aproximado, porque sale del GPS. Se corrige solo con un mapa de alturas en cuanto haya conexión.</p> } @else if (r.source === 'none') { <p class="muted">El GPS no dio la altura, así que no hay desnivel.</p> }
        @if (byHand(); as t) { <p class="muted">En la sesión se corrigió a mano: {{ t }}. Aquí se ve lo que grabó el GPS.</p> }</section>
      <section class="panel" aria-labelledby="kms"><h2 id="kms">Cada kilómetro</h2><km-list [splits]="parts()" [kind]="kind()" [mean]="sum().speed" [hills]="r.source !== 'none'" [(pick)]="pick"/></section>
      @if (r.source !== 'none') { <section class="panel" aria-labelledby="hills"><h2 id="hills">Perfil</h2><alt-profile [route]="r" [kind]="kind()" (spot)="point.set($event)"/></section> }
      <div class="act">@if (session(); as s) { <a class="btn" [routerLink]="s.end ? ['/hecha', s.id] : ['/']">{{ s.end ? 'Ver la sesión' : 'Volver a la sesión' }}</a> }<button type="button" class="btn primary" (click)="done()">Listo</button></div> }
      @else if (known()) { <p class="panel">{{ set() && data.state() !== 'local' ? 'Esta ruta aún no ha llegado a este dispositivo. Sale aquí en cuanto se sincronice.' : 'Esta ruta no está en este dispositivo.' }}</p> }</main>`,
  styles: `h1{flex:1} .map{position:relative} route-map{height:min(56dvh,480px);min-height:260px;border-radius:20px;--note:calc(4rem + 6px)} .key{position:absolute;left:10px;bottom:calc(1.75rem + 6px);display:flex;align-items:center;gap:8px;padding:5px 12px;border-radius:99px;background:var(--surface);font-size:.8125rem;font-weight:600;box-shadow:0 1px 6px #0004;pointer-events:none} .key i{width:52px;height:8px;border-radius:9px;box-shadow:0 0 0 1px currentColor}
    .met{box-shadow:inset 0 0 0 3px var(--ok)} .met ui-icon{color:var(--ok);flex:none} .met ul{list-style:none;padding:0;display:grid;gap:8px} .met li{display:flex;align-items:center;gap:12px} dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(6rem,1fr));gap:14px 12px} dl div{display:flex;flex-direction:column-reverse;justify-content:flex-end} dt{color:var(--muted);font-size:.875rem} dd{margin:0;font:800 1.5rem/1.15 var(--display);font-variant-numeric:tabular-nums} .act{flex-wrap:wrap} .act .btn{flex:1 1 8rem}`,
})
export class RoutePage {
  readonly id = input.required<string>(); private readonly routes = inject(Routes); private readonly t = inject(Training); readonly data = inject(Data); private readonly goals = inject(Goals); private readonly toast = inject(Toast); private readonly router = inject(Router); private readonly location = inject(Location);
  private readonly before = !!this.router.currentNavigation()?.previousNavigation;
  /** De lento a rápido, con los mismos colores que la ruta. */ readonly ramp = `linear-gradient(90deg,${COLORS.join()})`;
  constructor() { inject(RouteCare); }
  readonly set = computed(() => this.t.sets().find((s) => s.id === this.id())); private readonly item = computed(() => this.t.items().find((i) => i.id === this.set()?.item)); readonly session = computed(() => this.t.sessions().find((s) => s.id === this.item()?.session) ?? null);
  /** Lo de la sesión que se acaba de terminar: su resumen no se ha llegado a ver. */
  readonly met = computed(() => { const s = this.session(); return s?.end && Date.now() - s.end < 3_600_000 ? this.goals.metIn(s.id) : []; });
  private readonly file = resource({ params: () => ({ id: this.id(), at: this.routes.ids(), rough: this.routes.rough() }), loader: async ({ params }) => { await this.routes.opened; return this.routes.get(params.id); } });
  /** Sin su serie no se enseña: o se ha borrado, o es de otra cuenta. */
  readonly r = computed(() => (this.set() ? this.file.value() ?? null : null)); readonly known = computed(() => this.data.ready() && !this.file.isLoading());
  private readonly x = computed(() => { const i = this.item(); return i ? this.t.exercise(i.exercise) : null; }); readonly name = computed(() => this.x()?.name ?? 'Ruta'); readonly kind = computed<Cardio>(() => { const m = this.x()?.measure; return isCardio(m) ? m : 'outdoor'; });
  readonly back = computed(() => { const s = this.session(); return !s ? '/sesiones' : s.end ? `/hecha/${s.id}` : '/'; }); readonly when = computed(() => { const s = this.session(); return s ? spoken(s.start, s.end ?? s.start) : ''; });
  readonly sum = computed(() => summary(this.r()!)); readonly parts = computed(() => splits(this.r()!)); readonly colors = computed(() => tones(this.r()!).map((n) => COLORS[n]));
  readonly nums = computed(() => {
    const { dist, secs, speed, up, down } = this.sum(), flat = this.r()!.source === 'none', foot = CARDIO[this.kind()].pace !== 'kmh';
    return [{ name: 'km', text: two.format(Math.floor(dist / 10) / 100) }, { name: 'tiempo', text: clock(secs) }, ...(foot ? [{ name: `${PACE.km} de media`, text: speed ? clock(flip(speed, 'km')) : '–' }] : []), { name: `${PACE.kmh} de media`, text: one.format(speed / 1000) }, { name: 'de subida', text: flat ? '–' : `${up} m` }, { name: 'de bajada', text: flat ? '–' : `${down} m` }];
  });
  /** Lo apuntado, si ya no es lo que se grabó. */
  readonly byHand = computed(() => {
    const legs = this.set()?.legs, l = legs ? decodeLegs(legs) : [], s = this.sum(); if (l.length !== 1) return ''; const { dist, secs } = l[0]; if ((dist ?? 0) === s.dist && (secs ?? 0) === s.secs) return '';
    return [dist !== null && `${two.format(dist / 1000)} km`, secs !== null && clock(secs)].filter(Boolean).join(' en ');
  });

  readonly pick = signal<number | null>(null); readonly point = signal<{ lat: number; lon: number } | null>(null);
  /** El kilómetro elegido, con sus puntas justas. */
  readonly part = computed(() => {
    const k = this.pick() === null ? null : this.parts()[this.pick()!], r = this.r(); if (!k || !r) return null; const end = (d: number): Spot => ({ ...at(r, d), d, via: '' });
    return [end(k.from), ...r.spots.filter((s) => s.d > k.from && s.d < k.from + k.dist), end(k.from + k.dist)];
  });
  /** La salida, la llegada y los kilómetros, que en una ruta larga van de cinco en cinco o de diez en diez. */
  readonly marks = computed<Mark[]>(() => {
    const r = this.r()!, n = Math.floor(this.sum().dist / 1000), by = n > 60 ? 10 : n > 15 ? 5 : 1, a = r.spots[0], b = r.spots.at(-1); if (!a || !b) return [];
    return [...Array.from({ length: Math.floor(n / by) }, (_, i) => { const { lat, lon } = at(r, (i + 1) * by * 1000); return { lat, lon, text: String((i + 1) * by) }; }), { lat: a.lat, lon: a.lon, end: 'start' }, { lat: b.lat, lon: b.lon, end: 'finish' }];
  });

  async remove() { const undo = await this.routes.remove(this.id()); if (undo) { this.toast.show('Ruta borrada. Lo apuntado sigue en la sesión', false, { name: 'Deshacer', run: () => void this.toast.try(undo) }); this.leave(); } }
  private leave() { if (this.before) this.location.back(); else void this.router.navigateByUrl(this.back(), { replaceUrl: true }); }
  done() { void this.router.navigateByUrl('/'); }
}
