import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { addLeg, CARDIO, clock, decodeLegs, derived, distText, dropLeg, editLeg, encodeLegs, isSteady, lapsText, MAX_LEGS, nudge, PACE, put, solve, speedText, totals, type Cardio, type Leg, type LegField } from '@shared/src/cardio.js';
import type { Change } from '@shared/client/engine.js';
import { MAX_SETS, NO_LEGS, encodePlan, type Row } from '@shared/src/plan.js';
import { change, reshape, resize, type Past } from '@shared/src/training.js';
import type { View } from '../core/training';
import { Icon } from './icon';
import { LapProfile } from './lap-profile';
import { Stepper } from './stepper';

type Shape = 'steady' | 'laps';
const NAMES: Record<LegField, string> = { dist: 'Distancia', secs: 'Tiempo', speed: 'Velocidad', incline: 'Inclinación', climb: 'Desnivel', level: 'Nivel' }, FIRST = Array(4).fill(`${NO_LEGS}+${NO_LEGS}`).join(';');
/** Lo que se apunta de un cardio, de seguido o por intervalos. Con dos datos de distancia, tiempo y velocidad, el tercero sale solo. */
@Component({
  selector: 'cardio-fields', imports: [Icon, LapProfile, Stepper], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="two" role="group" aria-label="Cómo lo has hecho"><button type="button" [attr.aria-pressed]="steady()" (click)="shape('steady')">De seguido</button><button type="button" [attr.aria-pressed]="!steady()" (click)="shape('laps')">Por intervalos</button></div>
    @if (steady()) { @for (f of fields(); track f) { <ui-stepper [field]="f" [kind]="kind()" [label]="name(f)" [note]="note(f, 0)" [auto]="auto(0, f)" [value]="value(0, f)" [empty]="true" (step)="by(0, f, $event)" (put)="put(0, f, $event)"/> } }
    @else { <lap-profile [rows]="c().rows" [kind]="kind()"/>@if (sum().length) { <dl>@for (t of sum(); track t.name) { <div><dd>{{ t.value }}</dd><dt>{{ t.name }}</dt></div> }</dl> }<ng-content/>
      @if (all()) { <ui-stepper field="count" label="Vueltas" note="cuántas haces" [least]="least()" [most]="mostLaps" [value]="c().rows.length" (step)="more($event)" (put)="laps($event)"/> }
      @for (l of legs(); track $index; let j = $index) { <section [class.open]="open() === j"><button type="button" class="line" [attr.aria-expanded]="open() === j" (click)="open.set(open() === j ? -1 : j)"><b>Tramo {{ j + 1 }}</b><span>{{ varied(j) ? 'Distinto en cada vuelta' : say(l) }}</span><ui-icon [name]="open() === j ? 'up' : 'down'"/></button>
        @if (open() === j) { @for (f of fields(); track f) { <ui-stepper [field]="f" [kind]="kind()" [label]="name(f)" [note]="note(f, j)" [auto]="auto(j, f)" [value]="value(j, f)" [mixed]="mixed(j, f)" [empty]="true" (step)="by(j, f, $event)" (put)="put(j, f, $event)"/> }@if (legs().length > 1 && !lone()) { <button type="button" class="more" (click)="drop(j)"><ui-icon name="trash"/>Quitar este tramo</button> } }</section> }
      @if (legs().length < most) { <button type="button" class="more" (click)="add()"><ui-icon name="plus"/>Añadir un tramo</button> } }`,
  styles: `:host{display:flex;flex-direction:column;gap:10px} .two{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:16px;background:var(--raised)} .two button{min-height:44px;padding:4px 6px;border:0;border-radius:12px;background:none;color:var(--muted);font-weight:600} .two [aria-pressed=true]{background:var(--surface);color:var(--text);box-shadow:0 0 0 2px var(--accent)}
    dl{display:flex;flex-wrap:wrap;gap:4px 22px} dl div{display:flex;flex-direction:column} dd{margin:0;font:700 1.375rem/1.2 var(--display)} dt{font-size:.8125rem;color:var(--muted)}
    section{display:grid;gap:8px;padding:0 12px;border-radius:16px;background:color-mix(in srgb,var(--raised) 45%,transparent)} section.open{padding-bottom:12px} .line{display:flex;align-items:center;gap:10px;min-height:50px;padding:0;border:0;background:none;text-align:left} .line span{flex:1;min-width:0;overflow-wrap:anywhere;color:var(--muted)} .line ui-icon{color:var(--muted)}
    .more{display:inline-flex;align-items:center;gap:8px;align-self:start;justify-self:start;min-height:44px;padding:0 4px;border:0;background:none;color:var(--accent);font-weight:600} @media(max-height:720px){:host{gap:6px}}`,
})
export class CardioFields {
  readonly c = input.required<View>(); /** Las vueltas que se cambian. */ readonly rows = input.required<Row[]>(); /** Si son todas. */ readonly all = input.required<boolean>(); readonly past = input<Past[]>([]);
  /** Guarda un cambio, calculado sobre cómo esté el ejercicio cuando le toque. */ readonly act = input.required<(build: (c: View, rows: Row[]) => Change[], text?: string) => Promise<unknown>>();
  readonly most = MAX_LEGS; readonly mostLaps = MAX_SETS; readonly kind = computed(() => this.c().x.measure as Cardio); readonly steady = computed(() => isSteady(this.c().rows)); /** El tramo que se está cambiando. */ readonly open = signal(0);
  readonly legs = computed(() => decodeLegs(this.rows()[0].legs));
  /** Con una sola vuelta, si se quitara el penúltimo tramo dejarían de ser intervalos. */ readonly lone = computed(() => this.c().rows.length === 1 && this.legs().length < 3);
  /** De seguido manda la distancia. En los tramos suele saberse el tiempo, salvo nadando y remando. */
  readonly fields = computed(() => { const { fields, metres } = CARDIO[this.kind()]; return this.steady() || metres ? fields : (['secs', 'speed', 'dist', 'incline', 'climb', 'level'] as const).filter((f) => fields.includes(f)); });
  readonly sum = computed(() => {
    const k = this.kind(), t = totals(this.c().rows.map((r) => r.legs)), known = CARDIO[k].fields.includes('speed') && t.speed ? speedText(t.speed, k).split(' ') : null, part = (n: number) => (n ? ', sin los tramos en blanco' : '');
    const [dist, unit] = distText(t.dist, k).split(' '); return [...(t.secs ? [{ value: clock(t.secs), name: `en total${part(t.noSecs)}` }] : []), ...(t.dist ? [{ value: dist, name: unit + part(t.noDist) }] : []), ...(known ? [{ value: known[0], name: `${known.slice(1).join(' ')} de media` }] : [])];
  });

  name(f: LegField) { return f === 'speed' && CARDIO[this.kind()].pace !== 'kmh' ? 'Ritmo' : NAMES[f]; }
  note(f: LegField, j: number) {
    const { pace, metres } = CARDIO[this.kind()], unit = { dist: metres ? 'metros' : 'km', secs: 'minutos', speed: pace === 'kmh' ? PACE.kmh : `min ${PACE[pace].replace('min/', 'por ')}`, incline: '%', climb: 'metros de subida', level: 'el de la máquina' }[f];
    return this.auto(j, f) ? `${unit}, sale solo` : unit;
  }
  /** Un tramo suelto, dicho como dentro de una vuelta: «7:30 a 10 km/h». */
  say(l: Leg) { const legs = encodeLegs([l]); return legs === NO_LEGS ? 'Sin apuntar' : lapsText([legs, null], this.kind()).split(' · ')[0]; }
  private leg(r: Row, j: number) { return decodeLegs(r.legs)[j]; }
  /** Lo que se ve: lo escrito o, si se puede calcular, lo que sale. */
  value(j: number, f: LegField) { return solve(this.legs()[j])[f]; }
  auto(j: number, f: LegField) { return derived(this.legs()[j])?.field === f && this.fields().includes(f); }
  mixed(j: number, f: LegField) { const v = this.value(j, f); return this.rows().some((r) => { const l = this.leg(r, j); return l && solve(l)[f] !== v; }); }
  varied(j: number) { return this.fields().some((f) => this.mixed(j, f)); }

  private edit(to: (legs: string | null | undefined) => string) { return this.act()((c, rows) => change(c, rows, 'legs', to)); }
  by(j: number, f: LegField, k: number) { void this.edit((v) => editLeg(v, j, (l) => put(l, f, nudge(solve(l)[f], f, this.kind(), k)))); }
  put(j: number, f: LegField, v: number | null) { void this.edit((t) => editLeg(t, j, (l) => put(l, f, v))); }
  async add() { const n = this.legs().length; await this.edit(addLeg); this.open.set(n); }
  drop(j: number) { this.open.set(-1); void this.edit((v) => dropLeg(v, j)); }
  /** Con un solo tramo, al menos dos vueltas: una sola sería de seguido. Y las hechas no se quitan desde aquí. */
  readonly least = computed(() => this.floor(this.c().rows)); private floor(rows: Row[]) { return Math.max(decodeLegs(rows[0].legs).length > 1 ? 1 : 2, ...rows.map((r) => (r.id ? r.slot + 1 : 0))); }
  laps(n: number | null) { void this.act()((c) => resize(c, Math.max(this.floor(c.rows), n ?? 0))); }
  more(k: number) { void this.act()((c) => resize(c, Math.max(this.floor(c.rows), c.rows.length + k))); }

  /** Lo que había en la otra forma, por si se toca sin querer y se vuelve. */
  private readonly kept: Partial<Record<Shape, string>> = {};
  /** Pasa de una forma a la otra. Sale lo de la última vez que se hizo así o, si no la hay, en blanco. Se mira cómo está cuando le toca: un toque dado justo antes aún puede estar guardándose. */
  shape(to: Shape) {
    void this.act()((c) => {
      const steady = to === 'steady'; if (isSteady(c.rows) === steady) return []; const before = this.past().find((p) => isSteady(p.rows) === steady && p.rows.every((r) => r.legs));
      const plan = this.kept[to] ?? before?.plan ?? (steady ? NO_LEGS : FIRST); this.kept[steady ? 'laps' : 'steady'] = encodePlan(c.rows); this.open.set(0); return reshape(c, plan);
    }, this.c().done ? (to === 'steady' ? 'Ahora, de seguido. Vuelve a marcarlo' : 'Ahora, por intervalos. Vuelve a marcarlo') : undefined);
  }
}
