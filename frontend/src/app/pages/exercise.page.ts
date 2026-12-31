import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CARDIO, clock, flip, isCardio } from '@shared/src/cardio.js';
import { cardioBests, cardioMetrics, cardioText, formOf, runText, type Form } from '@shared/src/cardio-progress.js';
import { loadText, setsText } from '@shared/src/load.js';
import { bestOf, daysOf, MAX_ESTIMATE, metricsOf, PERIODS, pointsOf, since, valueText, type Metric, type Weights } from '@shared/src/progress.js';
import { Data } from '../core/data';
import { Exercises } from '../core/exercises';
import { Goals } from '../core/goals';
import { Routes } from '../core/routes';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { GoalCard } from '../ui/goal-card';
import { GoalForm } from '../ui/goal-form';
import { Icon } from '../ui/icon';
import { LineChart } from '../ui/line-chart';
import { RouteLinks } from '../ui/route-links';

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }), plain = (n: number) => n.toLocaleString('es-ES');
/** Cómo va un ejercicio: sus mejores marcas y lo de cada sesión, en gráfica y en tabla. */
@Component({
  selector: 'page-exercise', imports: [Back, GoalCard, GoalForm, Icon, LineChart, RouteLinks, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/progreso"/><h1>{{ x()?.name ?? 'Progreso' }}</h1></header><main class="page">@if (days().length) {
    @if (both()) { <div class="two" role="group" aria-label="Qué entrenamientos"><button type="button" [attr.aria-pressed]="form() === 'steady'" (click)="form.set('steady')">De seguido</button><button type="button" [attr.aria-pressed]="form() === 'laps'" (click)="form.set('laps')">Por intervalos</button></div> }
    <section class="panel" aria-labelledby="best"><h2 id="best">Mejores marcas@if (cardio() && !both()) { <small>{{ form() === 'steady' ? 'De seguido' : 'Por intervalos' }}</small> }</h2><dl>@for (b of bests(); track b.id) { <div><dt>{{ b.name }}</dt><dd>{{ b.value }}<small>{{ b.note }}</small></dd></div> }</dl>@if (timed()) { <p class="muted">El tiempo en cada distancia está calculado a ritmo medio, con lo que has hecho de seguido igual de largo o más.@if (mapped()) { Si grabaste la ruta, es el de su tramo más rápido.}</p> }</section>
    @for (v of mine(); track v.goal.id) { <goal-card [v]="v" (edit)="aim.open({ goal: v.goal, more: $event })"/> }<button type="button" class="btn" (click)="aim.open({ exercise: id() })"><ui-icon name="plus"/>Poner una meta</button><goal-form #aim/>
    <div class="filters"><select aria-label="Qué mirar" (change)="pick.set($any($event.target).value)">@for (m of metrics(); track m.id) { <option [value]="m.id" [selected]="m.id === metric().id">{{ m.name }}</option> }</select>
      <div role="group" aria-label="Periodo">@for (p of periods; track p.id) { <button type="button" class="chip" [attr.aria-pressed]="p.id === period()" (click)="chosen.set(p.id)">{{ p.name }}</button> }</div></div>
    <section class="panel" aria-labelledby="chart"><h2 id="chart">{{ metric().name }}<small>En cada sesión</small></h2>
      @if (points().length) { <line-chart [points]="axis().points" [label]="metric().name + ' en cada sesión'" [text]="axis().text" [short]="axis().short" [unit]="axis().unit" [least]="axis().least" [down]="axis().down" [goal]="goal()"/> } @else { <p class="muted">{{ rough() && inside().length ? 'En este periodo no hay series de ' + most + ' repeticiones o menos.' : cardio() && inside().length ? 'En este periodo no está apuntado.' : 'En este periodo no lo has hecho.' }}</p> }
      @if (cardio() && form() === 'laps' && hard.includes(metric().id)) { <p class="muted">El tramo fuerte es el {{ quick() ? 'más rápido' : 'de más nivel' }} de cada vuelta.</p> }
      @if (rough()) { <p class="muted">Es una estimación de lo que levantarías una sola vez: peso × (1 + repeticiones ÷ 30). Solo cuenta las series de {{ most }} repeticiones o menos; con más, falla mucho.</p> }
      @if (points().length) { <details #d (toggle)="table.set(d.open)"><summary>Ver como tabla</summary>@if (table()) { <div class="scroll"><table><caption class="sr">{{ metric().name }} en cada sesión</caption><thead><tr><th scope="col">Sesión</th><th scope="col">{{ cardio() ? 'Lo hecho' : 'Series' }}</th><th scope="col">{{ metric().name }}</th></tr></thead>
        <tbody>@for (r of rows(); track r.id) { <tr><th scope="row"><a [routerLink]="['/hecha', r.id]">{{ r.date }}</a></th><td>{{ r.sets }}<route-links [rows]="r.rows"/></td><td>{{ r.value }}</td></tr> }</tbody></table></div> }</details> }</section> }
    @else if (data.ready()) { <p class="muted">{{ x() ? 'Aún no lo has hecho en ninguna sesión.' : 'Este ejercicio no está en este dispositivo.' }}</p> }</main>`,
  styles: `.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(9rem,100%),1fr));gap:4px;padding:4px;border-radius:16px;background:var(--raised)} .two button{min-height:48px;padding:4px 6px;border:0;border-radius:12px;background:none;color:var(--muted);font-weight:600} .two [aria-pressed=true]{background:var(--surface);color:var(--text);box-shadow:0 0 0 2px var(--accent)}
    section{grid-template-columns:minmax(0,1fr);min-width:0} .scroll{overflow-x:auto} h2 small{display:block;color:var(--muted);font:500 .9375rem/1.35 var(--body)} dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(9.5rem,100%),1fr));gap:14px 20px} dt{color:var(--muted);font-size:.875rem} dd{margin:0;font:700 1.5rem/1.2 var(--display);overflow-wrap:anywhere} dd small{display:block;color:var(--muted);font:500 .875rem/1.35 var(--body)}
    .filters{min-width:0;display:flex;flex-wrap:wrap;gap:10px} .filters select{flex:1 1 13rem;min-width:0;min-height:48px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface)} .filters div{display:flex;flex-wrap:wrap;gap:8px} .chip:not([aria-pressed=true]){background:var(--surface)}
    summary{min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:600;cursor:pointer} table{width:100%;border-collapse:collapse;font-size:.9375rem} :is(th,td){padding:4px 10px 4px 0;border-bottom:1px solid var(--line);text-align:left;vertical-align:middle;overflow-wrap:anywhere} :is(th,td):last-child{padding-right:0;text-align:right;font-variant-numeric:tabular-nums} thead th{color:var(--muted);font-weight:600} a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:600}`,
})
export class ExercisePage {
  private readonly t = inject(Training); private readonly exercises = inject(Exercises); private readonly routes = inject(Routes); readonly data = inject(Data); readonly id = input.required<string>(); readonly periods = PERIODS; readonly most = MAX_ESTIMATE; readonly table = signal(false);
  readonly x = computed(() => this.exercises.get(this.id())); private readonly measure = computed(() => this.x()?.measure ?? 'weight'); private readonly past = computed(() => this.t.past(this.id()));
  readonly cardio = computed(() => { const m = this.measure(); return isCardio(m) ? m : null; });
  /** En el cardio, lo hecho de cada forma. No se mezclan nunca: de entrada sale la última que se hizo. */
  private readonly forms = computed(() => { const p = this.past(), of = (f: Form) => daysOf(p.filter((x) => formOf(x) === f)); return this.cardio() ? { steady: of('steady'), laps: of('laps') } : null; });
  readonly both = computed(() => { const f = this.forms(); return !!f?.steady.length && !!f.laps.length; });
  readonly form = linkedSignal<string, Form>({ source: () => { const p = this.past()[0]; return `${this.id()} ${p ? formOf(p) : 'steady'}`; }, computation: (s) => s.split(' ')[1] as Form });
  readonly days = computed(() => this.forms()?.[this.form()] ?? daysOf(this.past())); readonly metrics = computed<Metric[]>(() => { const k = this.cardio(); return k ? cardioMetrics(k, this.form(), this.days()) : metricsOf(this.measure() as Weights, this.days()); });
  readonly pick = signal('top'); readonly metric = computed(() => this.metrics().find((m) => m.id === this.pick()) ?? this.metrics()[0]); readonly rough = computed(() => this.metric().id === 'max');
  readonly hard = ['speed', 'hard', 'level']; readonly quick = computed(() => CARDIO[this.cardio()!].fields.includes('speed'));
  /** De entrada, el periodo más corto en el que hay algo que comparar. El que se elija se queda, también al pasar de una forma a la otra. */
  readonly chosen = linkedSignal<string | null>(() => (this.id(), null)); readonly period = computed(() => this.chosen() ?? PERIODS.find((p) => this.within(p.id).length > 1)?.id ?? 'all'); readonly inside = computed(() => this.within(this.period()));
  private within(period: string) { const from = since(PERIODS.find((p) => p.id === period)!.months, Date.now()); return this.days().filter((d) => d.at >= from); }
  readonly points = computed(() => pointsOf(this.inside(), this.metric()));
  private say(v: number, m: Metric) { const k = this.cardio(); return k ? cardioText(v, m.unit, k) : valueText(v, m.unit, m.id === 'max'); }
  /** Cómo se dibuja lo elegido: en qué unidades va el eje, y si lo mejor es lo más pequeño. */
  readonly axis = computed(() => {
    const m = this.metric(), k = this.cardio(), points = this.points(), text = (v: number) => this.say(v, m), as = (unit: number, short: (v: number) => string, least = 1) => ({ points, text, short, unit, least, down: false }), pace = m.unit === 'speed' && k ? CARDIO[k].pace : 'kmh';
    if (pace !== 'kmh') return { ...as(60, clock, 0.25), points: points.map((p) => ({ ...p, value: Math.round(flip(p.value, pace)) })), text: (v: number) => text(flip(v, pace)), down: true };
    if (m.unit === 'secs') return as(k && points.some((p) => p.value >= 600) ? 60 : 1, clock);
    return m.unit === 'kg' || m.unit === 'speed' || (m.unit === 'm' && k && !CARDIO[k].metres) ? as(1000, (v) => plain(v / 1000), k ? 0.5 : 1) : as(1, plain);
  });
  readonly bests = computed(() => {
    const k = this.cardio(), list = k ? cardioBests(this.days(), k, this.form(), this.routes.track) : this.metrics().flatMap((m) => { const b = bestOf(pointsOf(this.days(), m)); return b ? [{ id: m.id, name: m.name, value: this.say(b.value, m), note: b.row && m.unit === 'kg' ? loadText(b.row, this.measure()) : '', at: b.at }] : []; });
    return list.map((b) => ({ ...b, note: [b.note, day.format(b.at)].filter(Boolean).join(' · ') }));
  });
  /** Si hay alguna ruta entre lo hecho. */ readonly mapped = computed(() => this.days().some((d) => d.rows.some((r) => r.id && this.routes.track(r.id))));
  readonly timed = computed(() => !!this.cardio() && this.bests().some((b) => /^t\d/.test(b.id)));
  private readonly goals = inject(Goals); readonly mine = computed(() => this.goals.live().filter((v) => v.goal.exercise === this.id()));
  /** La meta que se puede señalar en la gráfica que se está viendo. */
  readonly goal = computed(() => {
    const g = this.mine()[0]?.goal, k = this.cardio(), m = this.metric().id; if (!g) return null;
    if (k) { const v = this.form() === 'laps' ? null : g.dist && g.secs ? (m === 'speed' ? (g.dist / g.secs) * 3600 : null) : m === 'dist' ? g.dist : m === 'secs' ? g.secs : null, pace = CARDIO[k].pace; return v ? { value: m === 'speed' && pace !== 'kmh' ? flip(v, pace) : v, text: `Meta: ${runText(g, k)}` } : null; }
    const v = m === 'top' ? ({ weight: g.weight, reps: g.reps, time: g.secs } as Record<Weights, number | null | undefined>)[this.measure() as Weights] : m === 'added' ? g.weight : null; return v ? { value: v, text: `Meta: ${this.say(v, this.metric())}` } : null;
  });
  readonly rows = computed(() => { const by = new Map(this.inside().map((d) => [d.id, d])); return this.points().map((p) => ({ id: p.id, date: day.format(p.at), rows: by.get(p.id)!.rows, sets: setsText(by.get(p.id)!.rows, this.measure()), value: this.say(p.value, this.metric()) })).reverse(); });
}
