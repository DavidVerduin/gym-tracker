import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal, viewChild, type WritableSignal } from '@angular/core';
import { CARDIO, isCardio, nudge, speedText, type Cardio } from '@shared/src/cardio.js';
import { formOf, nextRun } from '@shared/src/cardio-progress.js';
import { stepOf } from '@shared/src/load.js';
import { MUSCLES } from '@shared/src/muscles.js';
import { bestOf, daysOf, metricsOf, pointsOf } from '@shared/src/progress.js';
import { TARGET } from '@shared/src/quality.js';
import { Goals, type Goal } from '../core/goals';
import { Plans } from '../core/plans';
import { Prefs } from '../core/prefs';
import { Programs } from '../core/programs';
import { Routes } from '../core/routes';
import { Training } from '../core/training';
import { Stepper } from './stepper';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
/** Poner una meta o cambiarla. */
@Component({
  selector: 'goal-form', imports: [Stepper], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="goal-title"><form novalidate (submit)="$event.preventDefault(); save()"><h2 id="goal-title">{{ old() ? 'Cambiar meta' : 'Nueva meta' }}</h2>
    @if (!old() && !fixed()) { <label class="field"><span>Qué quieres conseguir</span><select (change)="kind($any($event.target).value)"><option value="mark" [selected]="type() === 'mark'">Una marca en un ejercicio</option><option value="sessions" [selected]="type() === 'sessions'">Sesiones por semana</option><option value="muscle" [selected]="type() === 'muscle'">Series de un músculo por semana</option><option value="cardio" [selected]="type() === 'cardio'">Minutos de cardio por semana</option></select></label> }
    @if (type() === 'mark') { @if (old() || fixed()) { <p class="muted">{{ x()?.name }}</p> } @else { <label class="field"><span>Ejercicio</span><select (change)="choose($any($event.target).value)"><option value="" disabled [selected]="!exercise()">Elige uno</option>@for (e of known(); track e.id) { <option [value]="e.id" [selected]="e.id === exercise()">{{ e.name }}</option> }</select></label> }
      @if (run(); as k) { @if (far()) { <ui-stepper field="dist" [kind]="k" label="Distancia" [note]="metres() ? 'metros' : 'km'" [value]="dist()" [empty]="true" (step)="dist.set(nudge(dist(), 'dist', k, $event))" (put)="dist.set($event)"/> }
        <ui-stepper field="secs" [kind]="k" label="Tiempo" note="minutos" [value]="secs()" [empty]="far()" (step)="secs.set(nudge(secs(), 'secs', k, $event))" (put)="secs.set($event)"/><p class="muted">Cuenta lo que hagas de seguido, no por intervalos.{{ speed() }}</p> }
      @else if (x(); as x) { <ui-stepper field="weight" label="Peso" [note]="x.measure === 'weight' ? 'kg' : 'kg añadidos'" [value]="weight()" [empty]="x.measure !== 'weight'" (step)="by(weight, $event * weigh())" (put)="weight.set($event)"/>
        @if (x.measure === 'time') { <ui-stepper field="secs" label="Tiempo" note="segundos" [value]="secs()" (step)="by(secs, $event * 5)" (put)="secs.set($event)"/> } @else { <ui-stepper field="reps" label="Repeticiones" note="en una serie" [value]="reps()" (step)="by(reps, $event)" (put)="reps.set($event)"/> } } }
    @else { @if (type() === 'muscle') { <label class="field"><span>Músculo</span><select (change)="muscle.set($any($event.target).value)">@for (m of muscles; track m[0]) { <option [value]="m[0]" [selected]="m[0] === muscle()">{{ m[1] }}</option> }</select></label> }
      @if (type() === 'cardio') { <ui-stepper field="mins" label="Minutos" note="por semana" [value]="count()" (step)="by(count, $event * 10)" (put)="count.set($event)"/><p class="muted">La OMS recomienda al menos 150 a ritmo moderado.</p> }
      @else { <ui-stepper field="count" [label]="type() === 'sessions' ? 'Sesiones' : 'Series'" note="por semana" [value]="count()" (step)="by(count, $event)" (put)="count.set($event)"/> } }
    <label class="field"><span>Fecha límite <small>(si quieres)</small></span><input type="date" [value]="due()" [min]="today" (change)="due.set($any($event.target).value)"></label>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    <div class="act">@if (old(); as g) { <button type="button" class="btn danger" (click)="box.close(); goals.remove(g.id)">Borrar</button>@if (!g.closed) { <button type="button" class="btn" (click)="box.close(); goals.close(g.id)">Cerrar meta</button> } } @else { <button type="button" class="btn" (click)="box.close()">Cancelar</button> }<button class="btn primary">Guardar</button></div></form></dialog>`,
  styles: `form{display:grid;gap:16px} .field small{color:var(--muted);font-weight:500} .act{flex-wrap:wrap} .act .btn{flex:1 1 7rem}`,
})
export class GoalForm {
  readonly goals = inject(Goals); private readonly t = inject(Training); private readonly plans = inject(Plans); private readonly programs = inject(Programs); private readonly prefs = inject(Prefs); private readonly routes = inject(Routes); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  readonly old = signal<Goal | null>(null); readonly fixed = signal(false); readonly type = signal<Goal['type']>('mark'); readonly exercise = signal(''); readonly weight = signal<number | null>(null); readonly reps = signal<number | null>(null); readonly secs = signal<number | null>(null); readonly dist = signal<number | null>(null); readonly muscle = signal('chest'); readonly count = signal<number | null>(3); readonly due = signal(''); readonly error = signal('');
  readonly muscles = Object.entries(MUSCLES); /** Los que ya se han hecho o están en una sesión preparada. */ readonly known = signal<{ id: string; name: string }[]>([]); readonly x = computed(() => (this.exercise() ? this.t.exercise(this.exercise()) : null)); today = '';

  /** Qué cardio es, si lo es. */ readonly run = computed<Cardio | null>(() => { const m = this.x()?.measure; return isCardio(m) ? m : null; }); readonly nudge = nudge;
  readonly far = computed(() => CARDIO[this.run()!].fields.includes('dist')); readonly metres = computed(() => !!CARDIO[this.run()!].metres);
  readonly speed = computed(() => { const k = this.run(), d = this.dist(), s = this.secs(); return k && d && s && CARDIO[k].fields.includes('speed') ? ` Es ir a ${speedText((d / s) * 3600, k)}.` : ''; });

  /** Una nueva, o cambiar la que se dé. `more`: vencida, para darle más plazo. */
  open({ goal, exercise, more, type }: { goal?: Goal; exercise?: string; more?: boolean; type?: Goal['type'] } = {}) {
    const now = new Date(); this.today = iso(now); this.old.set(goal ?? null); this.fixed.set(!!exercise); this.error.set(''); this.known.set(this.plans.offer([]).used.sort((a, b) => a.name.localeCompare(b.name, 'es')));
    this.kind(goal?.type ?? type ?? (exercise || this.known().length ? 'mark' : 'sessions')); this.muscle.set(goal?.muscle ?? 'chest'); if (goal?.count) this.count.set(goal.count); this.due.set(more ? iso(new Date(now.getFullYear(), now.getMonth() + 1, now.getDate())) : goal?.due ?? '');
    this.choose(goal?.exercise ?? exercise ?? ''); if (goal) { this.weight.set(goal.weight ?? null); this.reps.set(goal.reps ?? null); this.secs.set(goal.secs ?? null); this.dist.set(goal.dist ?? null); } this.box().nativeElement.showModal();
  }
  kind(type: Goal['type']) { this.type.set(type); this.count.set(type === 'cardio' ? 150 : type === 'muscle' ? this.prefs.all().target ?? TARGET : this.programs.active()?.perWeek ?? 3); }
  /** Propone un poco más que la mejor marca. */
  choose(id: string) {
    this.exercise.set(id); const x = this.x(), past = this.t.past(id); if (!x) return;
    if (isCardio(x.measure)) { const n = nextRun(daysOf(past.filter((p) => formOf(p) === 'steady')), x.measure, this.routes.track); this.dist.set(n.dist); this.secs.set(n.secs); return; }
    const days = daysOf(past), top = bestOf(pointsOf(days, metricsOf(x.measure, days)[0]));
    this.weight.set(x.measure === 'weight' ? (top ? top.value + stepOf('weight', x.gear) : 20_000) : null); this.reps.set(x.measure === 'weight' ? top?.row?.reps ?? 10 : x.measure === 'reps' ? (top?.value ?? 4) + 1 : null); this.secs.set(x.measure === 'time' ? (top?.value ?? 25) + 5 : null);
  }
  readonly weigh = computed(() => stepOf('weight', this.x()?.gear ?? ''));
  by(s: WritableSignal<number | null>, n: number) { s.update((v) => Math.max(s === this.weight ? 0 : 1, (v ?? 0) + n)); }
  async save() {
    const type = this.type(), x = this.x(), old = this.old(), due = this.due() || null, run = isCardio(x?.measure), fields: Partial<Goal> = type === 'mark' && run ? { type, exercise: this.exercise(), dist: this.dist(), secs: this.secs(), due } : type === 'mark' ? { type, exercise: this.exercise(), weight: this.weight() || null, reps: x?.measure === 'time' ? null : this.reps(), secs: x?.measure === 'time' ? this.secs() : null, due } : { type, ...(type === 'muscle' ? { muscle: this.muscle() } : {}), count: this.count(), due };
    const same = !!old && (Object.keys(fields) as (keyof Goal)[]).every((k) => k === 'due' || (old[k] ?? null) === (fields[k] ?? null)), hit = type === 'mark' && x && !same ? this.goals.look({ id: '', from: 0, ...fields } as Goal).hits[0] : null;
    const bad = type === 'mark' && !x ? 'Elige un ejercicio' : (type === 'mark' && run ? !fields.dist && !fields.secs : type === 'mark' ? !(x!.measure === 'time' ? fields.secs : fields.reps) || (x!.measure === 'weight' && !fields.weight) : !fields.count) ? 'Pon cuánto quieres conseguir' : due && due < this.today && due !== old?.due ? 'Esa fecha ya ha pasado' : hit ? `Eso ya lo hiciste el ${day.format(hit.at)}. Pon algo más difícil` : '';
    this.error.set(bad); if (bad) return; if (await this.goals.save(old?.id ?? null, fields)) this.box().nativeElement.close();
  }
}
