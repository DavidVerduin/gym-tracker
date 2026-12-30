import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CARDIO, distText, isCardio } from '@shared/src/cardio.js';
import type { Measure } from '@shared/src/exercises.js';
import { loadText, setsText } from '@shared/src/load.js';
import { bestOf, daysOf, MAX_ESTIMATE, metricsOf, PERIODS, pointsOf, since, valueText } from '@shared/src/progress.js';
import { Data } from '../core/data';
import { Exercises } from '../core/exercises';
import { Goals } from '../core/goals';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { GoalCard } from '../ui/goal-card';
import { GoalForm } from '../ui/goal-form';
import { Icon } from '../ui/icon';
import { LineChart } from '../ui/line-chart';

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }), clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/** Cómo va un ejercicio: sus mejores marcas y lo de cada sesión, en gráfica y en tabla. */
@Component({
  selector: 'page-exercise', imports: [Back, GoalCard, GoalForm, Icon, LineChart, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/progreso"/><h1>{{ x()?.name ?? 'Progreso' }}</h1></header><main class="page">@if (days().length) {
    <section class="panel" aria-labelledby="best"><h2 id="best">Mejores marcas</h2><dl>@for (b of bests(); track b.id) { <div><dt>{{ b.name }}</dt><dd>{{ b.value }}<small>{{ b.note }}</small></dd></div> }</dl></section>
    @for (v of mine(); track v.goal.id) { <goal-card [v]="v" (edit)="form.open({ goal: v.goal, more: $event })"/> }@if (!cardio()) { <button type="button" class="btn" (click)="form.open({ exercise: id() })"><ui-icon name="plus"/>Poner una meta</button> }<goal-form #form/>
    <div class="filters"><select aria-label="Qué mirar" (change)="pick.set($any($event.target).value)">@for (m of metrics(); track m.id) { <option [value]="m.id" [selected]="m.id === metric().id">{{ m.name }}</option> }</select>
      <div role="group" aria-label="Periodo">@for (p of periods; track p.id) { <button type="button" class="chip" [attr.aria-pressed]="p.id === period()" (click)="period.set(p.id)">{{ p.name }}</button> }</div></div>
    <section class="panel" aria-labelledby="chart"><h2 id="chart">{{ metric().name }}<small>En cada sesión</small></h2>
      @if (points().length) { <line-chart [points]="points()" [label]="metric().name + ' en cada sesión'" [text]="text()" [short]="short()" [unit]="metric().unit === 'kg' || km() ? 1000 : 1" [goal]="goal()"/> } @else { <p class="muted">{{ rough() && inside().length ? 'En este periodo no hay series de ' + most + ' repeticiones o menos.' : 'En este periodo no lo has hecho.' }}</p> }
      @if (rough()) { <p class="muted">Es una estimación de lo que levantarías una sola vez: peso × (1 + repeticiones ÷ 30). Solo cuenta las series de {{ most }} repeticiones o menos; con más, falla mucho.</p> }
      @if (points().length) { <details #d (toggle)="table.set(d.open)"><summary>Ver como tabla</summary>@if (table()) { <div class="scroll"><table><caption class="sr">{{ metric().name }} en cada sesión</caption><thead><tr><th scope="col">Sesión</th><th scope="col">{{ cardio() ? 'Lo hecho' : 'Series' }}</th><th scope="col">{{ metric().name }}</th></tr></thead>
        <tbody>@for (r of rows(); track r.id) { <tr><th scope="row"><a [routerLink]="['/hecha', r.id]">{{ r.date }}</a></th><td>{{ r.sets }}</td><td>{{ r.value }}</td></tr> }</tbody></table></div> }</details> }</section> }
    @else if (data.ready()) { <p class="muted">{{ x() ? 'Aún no lo has hecho en ninguna sesión.' : 'Este ejercicio no está en este dispositivo.' }}</p> }</main>`,
  styles: `section{grid-template-columns:minmax(0,1fr);min-width:0} .scroll{overflow-x:auto} h2 small{display:block;color:var(--muted);font:500 .9375rem/1.35 var(--body)} dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(9.5rem,100%),1fr));gap:14px 20px} dt{color:var(--muted);font-size:.875rem} dd{margin:0;font:700 1.5rem/1.2 var(--display);overflow-wrap:anywhere} dd small{display:block;color:var(--muted);font:500 .875rem/1.35 var(--body)}
    .filters{min-width:0;display:flex;flex-wrap:wrap;gap:10px} .filters select{flex:1 1 13rem;min-width:0;min-height:48px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)} .filters div{display:flex;flex-wrap:wrap;gap:8px} .chip:not([aria-pressed=true]){background:var(--surface)}
    summary{min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:600;cursor:pointer} table{width:100%;border-collapse:collapse;font-size:.9375rem} :is(th,td){padding:4px 10px 4px 0;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle;overflow-wrap:anywhere} :is(th,td):last-child{padding-right:0;text-align:right;font-variant-numeric:tabular-nums} thead th{color:var(--muted);font-weight:600} a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:600}`,
})
export class ExercisePage {
  private readonly t = inject(Training); private readonly exercises = inject(Exercises); readonly data = inject(Data); readonly id = input.required<string>(); readonly periods = PERIODS; readonly most = MAX_ESTIMATE; readonly table = signal(false);
  readonly x = computed(() => this.exercises.get(this.id())); private readonly measure = computed(() => this.x()?.measure ?? 'weight'); readonly days = computed(() => daysOf(this.t.past(this.id()))); readonly metrics = computed(() => metricsOf(this.measure(), this.days()));
  readonly pick = signal('top'); readonly metric = computed(() => this.metrics().find((m) => m.id === this.pick()) ?? this.metrics()[0]); readonly rough = computed(() => this.metric().id === 'max');
  /** De entrada, el periodo más corto en el que hay algo que comparar. */
  readonly period = linkedSignal<string>(() => (this.id(), PERIODS.find((p) => this.within(p.id).length > 1)?.id ?? 'all')); readonly inside = computed(() => this.within(this.period()));
  private within(period: string) { const from = since(PERIODS.find((p) => p.id === period)!.months, Date.now()); return this.days().filter((d) => d.at >= from); }
  readonly points = computed(() => pointsOf(this.inside(), this.metric()));
  readonly cardio = computed(() => isCardio(this.measure())); /** Las distancias van en km, salvo nadando y remando. */ readonly km = computed(() => { const m = this.measure(); return this.metric().unit === 'm' && isCardio(m) && !CARDIO[m].metres; });
  private say(v: number, m: { id: string; unit: 'kg' | 'reps' | 'secs' | 'm' }) { return m.unit === 'm' ? distText(v, this.measure()) : valueText(v, m.unit, m.id === 'max'); }
  readonly text = computed(() => { const m = this.metric(); return (v: number) => this.say(v, m); }); readonly short = computed(() => { const u = this.metric().unit, km = this.km(); return (v: number) => (u === 'secs' ? clock(v) : km ? (v / 1000).toLocaleString('es-ES') : valueText(v, u === 'm' ? 'reps' : u).split(' ')[0]); });
  readonly bests = computed(() => this.metrics().flatMap((m) => { const b = bestOf(pointsOf(this.days(), m)); return b ? [{ id: m.id, name: m.name, value: this.say(b.value, m), note: [b.row && m.unit === 'kg' ? loadText(b.row, this.measure()) : '', day.format(b.at)].filter(Boolean).join(' · ') }] : []; }));
  private readonly goals = inject(Goals); readonly mine = computed(() => this.goals.live().filter((v) => v.goal.exercise === this.id()));
  /** La meta que se puede señalar en la gráfica que se está viendo. */
  readonly goal = computed(() => { const g = this.mine()[0]?.goal, v = g && (this.pick() === 'top' ? ({ weight: g.weight, reps: g.reps, time: g.secs } as Partial<Record<Measure, number | null>>)[this.measure()] : this.pick() === 'added' ? g.weight : null); return v ? { value: v, text: `Meta: ${this.text()(v)}` } : null; });
  readonly rows = computed(() => { const by = new Map(this.inside().map((d) => [d.id, d])); return this.points().map((p) => ({ id: p.id, date: day.format(p.at), sets: setsText(by.get(p.id)!.rows, this.measure()), value: this.text()(p.value) })).reverse(); });
}
