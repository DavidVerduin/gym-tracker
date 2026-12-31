import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import type { Template } from '@shared/src/prepared.js';
import { recent, type Session } from '@shared/src/training.js';
import { ago } from '@shared/src/when.js';
import { RouterLink } from '@angular/router';
import { Plans } from '../core/plans';
import { Programs } from '../core/programs';
import { Training } from '../core/training';
import { Icon } from './icon';
import { NewVersion } from './new-version';
import { PlanRow } from './plan-row';

/** Sin sesión en marcha: la que toca del grupo, otra preparada, repetir alguna de las últimas o ir desde cero. */
@Component({
  selector: 'ui-start', imports: [Icon, NewVersion, PlanRow, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<new-version/><h1>¿Qué toca hoy?</h1>
    @if (group(); as p) { <section aria-labelledby="group"><h2 id="group">{{ p.name }}<small>{{ programs.week(p) }}</small></h2>@for (x of rows(); track x.id; let f = $first) { <button type="button" class="panel" [class.hot]="f" (click)="plans.start(x)"><plan-row icon="play" [id]="x.id" [name]="x.name" [about]="plans.about(x.id)" [next]="f"><ui-icon name="go"/></plan-row></button> }</section> }
    @if (others().length) { <section aria-labelledby="ready"><h2 id="ready">{{ group() ? 'Otras preparadas' : 'Preparadas' }}</h2>@for (x of others(); track x.id) { <button type="button" class="panel" (click)="plans.start(x)"><plan-row icon="play" [id]="x.id" [name]="x.name" [about]="plans.about(x.id)"><ui-icon name="go"/></plan-row></button> }</section> }
    @if (again().length) { <section aria-labelledby="again"><h2 id="again">Repetir</h2>@for (s of again(); track s.id) { <button type="button" class="panel row" (click)="t.repeat(s)"><ui-icon name="play"/><span><b>{{ s.name }}</b><small>{{ when(s) }}</small></span><ui-icon name="go"/></button> }</section> }
    @if (!any()) { <p class="muted">Empieza una sesión y añade los ejercicios que vayas a hacer. La próxima vez podrás repetirla con un toque.</p> }
    <button type="button" class="btn" [class.primary]="!any()" (click)="t.start()"><ui-icon name="plus"/>Empezar una sesión vacía</button>
    <button type="button" class="btn" data-tour="fuera" (click)="out.emit()"><ui-icon name="map"/>Salir a correr</button>
    <a class="btn" routerLink="/cardio"><ui-icon name="cardio"/>Apuntar cardio</a>
    <a class="btn" routerLink="/otro-dia"><ui-icon name="calendar"/>Apuntar otro día</a>`,
  styles: `:host{display:grid;gap:16px} section{display:grid;gap:10px} h2 small{display:block;font:500 .9375rem/1.4 var(--body);color:var(--muted)} .panel{width:100%;border:0;text-align:left;padding:14px 18px} .hot{box-shadow:inset 0 0 0 3px var(--accent)} .btn{min-height:56px}`,
})
export class Start {
  readonly out = output(); readonly t = inject(Training); readonly plans = inject(Plans); readonly programs = inject(Programs);
  readonly group = computed(() => { const p = this.programs.active(); return p && this.programs.of(p.id).length ? p : null; });
  /** Las del grupo, con la que toca delante. */
  readonly rows = computed(() => { const p = this.group(); if (!p) return []; const l = this.programs.of(p.id), next = this.programs.next(p.id); return [...l.filter((x) => x.id === next?.id), ...l.filter((x) => x.id !== next?.id)]; });
  readonly others = computed<Template[]>(() => { const p = this.group(); return this.plans.all().filter((x) => !p || x.program !== p.id); });
  /** Las que salieron de una preparada ya están arriba. */
  readonly again = computed(() => recent(this.t.sessions().filter((s) => !this.plans.has(s.template)), 4)); readonly any = computed(() => !!(this.again().length + this.plans.all().length));
  when(s: Session) { return `${ago(s.start, Date.now())} · ${this.t.about(s.id)}`; }
}
