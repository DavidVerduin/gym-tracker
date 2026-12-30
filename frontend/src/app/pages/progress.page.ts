import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isCardio } from '@shared/src/cardio.js';
import { search } from '@shared/src/exercises.js';
import { ago } from '@shared/src/when.js';
import { Data } from '../core/data';
import { Goals } from '../core/goals';
import { Training } from '../core/training';
import { CardioWeekCard } from '../ui/cardio-week';
import { ExercisePhoto } from '../ui/exercise-photo';
import { GoalCard } from '../ui/goal-card';
import { GoalForm } from '../ui/goal-form';
import { Icon } from '../ui/icon';
import { Nav } from '../ui/nav';

/** Cómo va lo entrenado. */
@Component({
  selector: 'page-progress', imports: [CardioWeekCard, ExercisePhoto, GoalCard, GoalForm, Icon, Nav, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Progreso</h1></header><main class="page">@if (data.ready()) { <section aria-labelledby="goals"><h2 id="goals">Metas</h2>@for (v of goals.live(); track v.goal.id) { <goal-card [v]="v" (edit)="form.open({ goal: v.goal, more: $event })"/> } @empty { <p class="muted">Ponte una meta y aquí verás cuánto te falta.</p> }
      <button type="button" class="btn" (click)="form.open()"><ui-icon name="plus"/>Nueva meta</button><a class="btn" routerLink="/analisis"><ui-icon name="chart"/>Análisis de tus semanas</a><a class="btn" routerLink="/sesiones"><ui-icon name="calendar"/>Sesiones hechas</a>@if (goals.over().length) { <details><summary>Anteriores ({{ goals.over().length }})</summary>@for (v of goals.over(); track v.goal.id) { <goal-card [v]="v" (edit)="form.open({ goal: v.goal })"/> }</details> }</section>
    @if (moves()) { <cardio-week [w]="goals.week()" [offer]="!weekly()" (goal)="form.open({ type: 'cardio' })"/> } }
    @if (all().length) {
    <section aria-labelledby="mine"><h2 id="mine">Tus ejercicios</h2>@if (all().length > 8) { <input type="search" aria-label="Buscar ejercicio" placeholder="Nombre, músculo o material" autocomplete="off" enterkeyhint="search" [value]="query()" (input)="query.set($any($event.target).value)"> }
      @for (e of shown(); track e.x.id) { <a class="panel row" [routerLink]="['/progreso', e.x.id]"><exercise-photo [x]="e.x"/><span><b>{{ e.x.name }}</b><small>{{ e.about }}</small></span><ui-icon name="go"/></a> } @empty { <p class="muted">No has hecho ninguno que se llame así.</p> }</section> }
    @else if (data.ready()) { <p class="muted">Todavía no hay nada que enseñar. Aquí saldrá lo que vayas entrenando.</p> }</main><ui-nav/><goal-form #form/>`,
  styles: `section,details[open]{display:grid;gap:10px} section .btn{min-height:52px} summary{min-height:44px;display:flex;align-items:center;color:var(--accent);font-weight:600;cursor:pointer} input{min-height:52px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);min-width:0} a.panel{padding:12px 16px 12px 12px} exercise-photo{width:56px;height:56px;border-radius:14px}`,
})
export class ProgressPage {
  readonly data = inject(Data); readonly goals = inject(Goals); private readonly t = inject(Training); readonly query = signal('');
  readonly all = computed(() => this.t.done().map(({ exercise, times, last }) => ({ x: this.t.exercise(exercise), about: `${ago(last, Date.now())} · ${times === 1 ? '1 sesión' : `${times} sesiones`}` })));
  /** Lo de la semana sale a quien haya hecho cardio alguna vez. */ readonly moves = computed(() => this.t.done().some((d) => isCardio(this.t.exercise(d.exercise).measure))); readonly weekly = computed(() => this.goals.live().some((v) => v.goal.type === 'cardio'));
  readonly shown = computed(() => { const l = this.all(); if (!this.query().trim()) return l; const fits = new Set(search(l.map((e) => e.x), this.query()).map((x) => x.id)); return l.filter((e) => fits.has(e.x.id)); });
}
