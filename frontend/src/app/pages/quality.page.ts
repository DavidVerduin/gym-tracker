import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { loadText } from '@shared/src/load.js';
import { MUSCLES } from '@shared/src/muscles.js';
import { valueText } from '@shared/src/progress.js';
import { lately, observe, planned, stalled, TARGET, type Load } from '@shared/src/quality.js';
import { PREFS_ID } from '@shared/src/schema.js';
import { Data } from '../core/data';
import { Exercises } from '../core/exercises';
import { Plans } from '../core/plans';
import { Prefs } from '../core/prefs';
import { Programs } from '../core/programs';
import { Training } from '../core/training';
import { Week } from '../core/week';
import { Back } from '../ui/back';
import { MuscleWatch } from '../ui/muscle-watch';
import { Stepper } from '../ui/stepper';

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 }), range = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' }), date = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const many = (n: number, one: string, more: string) => `${number.format(n)} ${n === 1 ? one : more}`, series = (n: number) => many(n, 'serie', 'series');
/** Algo que mirar, con los datos de los que sale. */
interface Note { title: string; data: { name: string; value: string; link?: string }[]; why: string }

/** Si las semanas están bien repartidas, las que se han hecho o las de un grupo. Observaciones con sus datos, sin nota. */
@Component({
  selector: 'page-quality', imports: [Back, MuscleWatch, RouterLink, Stepper], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/progreso"/><h1>Análisis</h1></header><main class="page">@if (data.ready()) {
    @if (programs.all().length) { <div class="chips" role="group" aria-label="Qué analizar"><button type="button" class="chip" [attr.aria-pressed]="!group()" (click)="see(null)">Lo hecho</button>@for (p of programs.all(); track p.id) { <button type="button" class="chip" [attr.aria-pressed]="group()?.id === p.id" (click)="see(p.id)">{{ p.name }}</button> }</div> }
    <p id="about">{{ about() }}</p>
    @if (week(); as w) {
      <section class="panel" aria-label="Tu objetivo"><ui-stepper field="count" label="Tu objetivo" note="series por músculo y semana" [least]="1" [most]="50" [value]="target()" (step)="aim($event, true)" (put)="aim($event ?? start)"/>
        <details><summary>De dónde sale el {{ start }}</summary><p>Es el valor inicial, una referencia y no una regla. Un repaso de 15 estudios (Schoenfeld, Ogborn y Krieger, 2017) vio que hacer más series por músculo a la semana da algo más de músculo, con datos hasta unas diez. Si empiezas o tienes poco tiempo, con menos también se mejora: pon el que te sirva.</p></details></section>
      <section aria-labelledby="notes"><h2 id="notes">Qué mirar</h2>@for (n of notes(); track n.title) { <article class="panel"><h3>{{ n.title }}</h3><ul>@for (d of n.data; track d.name) { <li>@if (d.link) { <a [routerLink]="d.link">{{ d.name }}</a> } @else { <b>{{ d.name }}</b> } <span>{{ d.value }}</span></li> }</ul><p class="muted">{{ n.why }}</p></article> }
        @empty { <p class="panel">Nada que señalar: los músculos que vigilas llegan a tu objetivo y empujas y tiras parecido.</p> }</section>
      <section class="panel" aria-labelledby="series"><h2 id="series">Series por semana<small>La línea marca tu objetivo</small></h2><ul class="bars">@for (x of bars(); track x.m) { <li><b>{{ x.name }}</b> <span>{{ x.text }}</span><i aria-hidden="true"><i [style.width.%]="x.wide"></i><i class="aim" [style.left.%]="line()"></i></i></li> }</ul>
        <p class="muted">Cada serie cuenta entera para los músculos principales y media para los que ayudan. Un día cuenta si el músculo hace al menos una serie.</p><button type="button" class="btn" (click)="watch.open()">Elegir qué músculos vigilar</button></section>
      <section class="panel" aria-labelledby="sides"><h2 id="sides">Empujar y tirar</h2><ul class="bars">@for (x of sides(); track x.name) { <li><b>{{ x.name }}</b> <span>{{ x.text }}</span><i aria-hidden="true"><i [style.width.%]="x.wide"></i></i></li> }</ul><p class="muted">{{ both }}</p></section> }
    }</main><muscle-watch #watch/>`,
  styles: `section:not(.panel){display:grid;gap:10px} .chips{display:flex;flex-wrap:wrap;gap:8px} .chip{overflow-wrap:anywhere} .chip:not([aria-pressed=true]){background:var(--surface)} h2 small{display:block;color:var(--muted);font:500 .9375rem/1.35 var(--body)} h3{font:700 1.125rem/1.25 var(--display)} .muted{font-size:.875rem} .btn{min-height:52px}
    summary{min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:600;cursor:pointer} ul{list-style:none;padding:0;display:grid;gap:8px} li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 14px;min-width:0} li :is(b,a,span){overflow-wrap:anywhere;min-width:0} a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);font-weight:700} article li{align-items:center}
    .bars{gap:14px} .bars li>i{position:relative;flex:0 0 100%;height:10px;margin-top:4px;border-radius:99px;background:var(--raised)} .bars li>i>i{position:absolute;inset:0 auto 0 0;border-radius:99px;background:var(--accent)} .bars li>i>.aim{inset:-4px auto -4px 0;width:2px;margin-left:-2px;border-radius:0;background:var(--text)}`,
})
export class QualityPage {
  readonly data = inject(Data); readonly programs = inject(Programs); private readonly t = inject(Training); private readonly exercises = inject(Exercises); private readonly plans = inject(Plans); private readonly prefs = inject(Prefs); private readonly router = inject(Router); private readonly vigil = inject(Week);
  readonly start = TARGET; readonly both = 'Empujar es pecho, hombros y tríceps; tirar es espalda, trapecios, hombro posterior y bíceps. Aquí cada serie cuenta una vez.';
  /** El grupo que se analiza. Sin él, lo que se ha hecho. */
  readonly grupo = input<string>(); readonly group = computed(() => this.programs.get(this.grupo() ?? '')); readonly target = computed(() => this.prefs.all().target ?? TARGET);
  private readonly done = computed(() => lately({ sessions: this.t.sessions(), items: this.t.items(), sets: this.t.sets(), exercise: (id) => this.exercises.get(id), now: Date.now() }));
  private readonly plan = computed(() => { const p = this.group(); return p && planned(this.programs.of(p.id).map((x) => this.plans.cardsOf(x.id).map((c) => [c.x, c.rows.length])), p.perWeek); });
  readonly week = computed(() => { const d = this.done(); return this.group() ? this.plan() : d.ready ? d : null; });
  readonly about = computed(() => {
    const p = this.group(), d = this.done(); if (p) return this.plan() ? `${p.name}, tal como está preparado: ${many(p.perWeek, 'sesión', 'sesiones')} por semana.` : `${p.name} aún no tiene ejercicios que analizar.`;
    if (d.ready) return `Media de ${d.weeks} semanas, del ${range.format(d.from)} al ${range.format(d.to - 1)}.${d.idle ? ` ${d.idle === 1 ? 'Otra sin entrenar no cuenta' : `Otras ${d.idle} sin entrenar no cuentan`}.` : ''}`;
    return d.left === 14 ? 'Todavía no hay nada apuntado. Con dos semanas de datos te dirá si repartes bien las series.' : d.left ? `Aún es pronto para sacar conclusiones: hacen falta dos semanas de datos y ${d.left === 1 ? 'queda 1 día' : `quedan ${d.left} días`}.` : 'En las últimas semanas casi no hay entrenamientos. Para sacar conclusiones hacen falta dos semanas con alguno.';
  });
  readonly notes = computed<Note[]>(() => {
    const w = this.week(); if (!w) return []; const per = (l: Load[], value: (x: Load) => string) => l.map((x) => ({ name: MUSCLES[x.m], value: value(x) }));
    const list = observe(w, { target: this.target(), watch: this.vigil.watch() }).map((n): Note => {
      switch (n.id) {
        case 'none': return { title: 'Sin ninguna serie', data: per(n.muscles, () => ''), why: 'Son músculos que vigilas y no se trabajan, tampoco de paso.' };
        case 'low': return { title: `Por debajo de ${series(this.target())} a la semana`, data: per(n.muscles, (x) => series(x.series)), why: 'De los músculos que vigilas, los que no llegan a tu objetivo.' };
        case 'oneday': return { title: 'Todo en un solo día', data: per(n.muscles, (x) => series(x.series)), why: 'Llegan a tu objetivo, pero de una vez. Repartidas en dos días, las últimas series se hacen con más fuerza.' };
        case 'balance': return { title: n.more === 'push' ? 'Empujas bastante más de lo que tiras' : 'Tiras bastante más de lo que empujas', data: [{ name: 'Empujar', value: series(w.push) }, { name: 'Tirar', value: series(w.pull) }], why: 'Un lado hace al menos la mitad más de series que el otro.' };
      }
    });
    const stuck = this.group() ? [] : stalled(this.t.done().map((d) => { const x = this.t.exercise(d.exercise); return { x, measure: x.measure, past: this.t.past(d.exercise) }; }), Date.now());
    if (stuck.length) list.push({ title: `${many(stuck.length, 'ejercicio', 'ejercicios')} sin mejorar`, data: stuck.map((s) => ({ name: s.x.name, link: `/progreso/${s.x.id}`, value: `Mejor: ${s.best.row && s.measure !== 'time' ? loadText(s.best.row, s.measure) : valueText(s.best.value, s.metric.unit)}. Última mejora el ${date.format(s.since)}, hace ${s.times} sesiones` })), why: 'En tres semanas o más no han subido en nada: ni en la mejor serie, ni en el total de la sesión.' });
    return list;
  });
  private readonly top = computed(() => Math.max(this.target(), ...(this.week()?.muscles ?? []).map((x) => x.series))); readonly line = computed(() => (100 * this.target()) / this.top());
  readonly bars = computed(() => {
    const l = this.week()?.muscles ?? [], none = this.vigil.watch().filter((m) => !l.some((x) => x.m === m)).map((m) => ({ m, series: 0, days: 0 }));
    return [...l, ...none].map((x) => ({ m: x.m, name: MUSCLES[x.m], text: x.series ? `${series(x.series)} · ${many(x.days, 'día', 'días')}` : 'Ninguna serie', wide: (100 * x.series) / this.top() }));
  });
  readonly sides = computed(() => { const w = this.week(), top = Math.max(1, w?.push ?? 0, w?.pull ?? 0); return [['Empujar', w?.push ?? 0], ['Tirar', w?.pull ?? 0]].map(([name, n]) => ({ name: name as string, text: series(n as number), wide: (100 * (n as number)) / top })); });
  see(grupo: string | null) { void this.router.navigate([], { queryParams: { grupo }, replaceUrl: true }); }
  aim(n: number, more = false) { void this.t.act(() => [{ do: 'set', entity: 'prefs', id: PREFS_ID, fields: { target: Math.min(50, Math.max(1, Math.round(more ? this.target() + n : n))) } }]); }
}
