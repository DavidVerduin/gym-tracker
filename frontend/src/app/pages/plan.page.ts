import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CATALOG } from '@shared/src/exercises.js';
import { Data } from '../core/data';
import { Plans } from '../core/plans';
import { Programs } from '../core/programs';
import { Icon } from '../ui/icon';
import { Nav } from '../ui/nav';
import { PlanRow } from '../ui/plan-row';

/** Preparar lo que se va a entrenar: grupos de sesiones, sesiones sueltas y ejercicios. */
@Component({
  selector: 'page-plan', imports: [RouterLink, Icon, Nav, PlanRow], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Preparar</h1></header><main class="page">@if (data.ready()) {
    <section aria-labelledby="mine"><h2 id="mine">Tus sesiones</h2>@for (x of programs.loose(); track x.id) { <a class="panel" [routerLink]="['/preparar', x.id]"><plan-row [id]="x.id" [name]="x.name" [about]="plans.about(x.id)"><ui-icon name="go"/></plan-row></a> }
      @if (!plans.all().length) { <p class="muted">Prepara aquí tus sesiones, en el móvil o en el ordenador, y en el gimnasio las empiezas con un toque.</p> } @else if (!programs.loose().length) { <p class="muted">Todas están en un grupo.</p> }
      <button type="button" class="btn" [class.primary]="!plans.all().length" (click)="create()"><ui-icon name="plus"/>Nueva sesión</button></section>
    <section aria-labelledby="groups"><h2 id="groups">Grupos</h2>@for (p of programs.all(); track p.id) { <a class="panel row" [routerLink]="['/grupo', p.id]"><ui-icon name="group"/><span><b>{{ p.name }}</b><small>{{ programs.about(p) }}</small><small>{{ programs.all().length > 1 && programs.active()?.id === p.id ? 'Siguiéndolo · ' : '' }}{{ programs.week(p) }}</small></span><ui-icon name="go"/></a> } @empty { <p class="muted">Junta las sesiones que repites, por ejemplo Empuje, Tirón y Pierna, y te dirá cuál toca.</p> }
      <button type="button" class="btn" (click)="group()"><ui-icon name="plus"/>Nuevo grupo</button></section> }
    <a class="panel row" routerLink="/ejercicios"><ui-icon name="dumbbell"/><span><b>Ejercicios</b><small>Busca entre {{ total }} o crea los tuyos</small></span><ui-icon name="go"/></a></main><ui-nav/>`,
  styles: `section{display:grid;gap:10px;margin-bottom:8px} .btn{min-height:56px} a.panel:not(.row){display:block;color:inherit;text-decoration:none}`,
})
export class PlanPage {
  readonly total = CATALOG.length; readonly data = inject(Data); readonly plans = inject(Plans); readonly programs = inject(Programs); private readonly router = inject(Router);
  create() { void this.router.navigate(['/preparar', this.plans.draft()], { queryParams: { nueva: 1 } }); }
  group() { void this.router.navigate(['/grupo', this.programs.draft()], { queryParams: { nuevo: 1 } }); }
}
