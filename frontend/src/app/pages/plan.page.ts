import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CATALOG } from '@shared/src/exercises.js';
import { Data } from '../core/data';
import { Plans } from '../core/plans';
import { Icon } from '../ui/icon';
import { Nav } from '../ui/nav';
import { OfflineBadge } from '../ui/offline-badge';

/** Preparar lo que se va a entrenar. */
@Component({
  selector: 'page-plan', imports: [RouterLink, Icon, Nav, OfflineBadge], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Preparar</h1></header><main class="page">@if (data.ready()) {
    <section aria-labelledby="mine"><h2 id="mine">Tus sesiones</h2>@for (x of plans.all(); track x.id) { <a class="panel row" [routerLink]="['/preparar', x.id]"><ui-icon name="list"/><span><b>{{ x.name }}</b><small>{{ plans.about(x.id) }}</small><offline-badge [id]="x.id"/></span><ui-icon name="go"/></a> } @empty { <p class="muted">Prepara aquí tus sesiones, en el móvil o en el ordenador, y en el gimnasio las empiezas con un toque.</p> }
      <button type="button" class="btn primary" (click)="create()"><ui-icon name="plus"/>Nueva sesión</button></section> }
    <a class="panel row" routerLink="/ejercicios"><ui-icon name="dumbbell"/><span><b>Ejercicios</b><small>Busca entre {{ total }} o crea los tuyos</small></span><ui-icon name="go"/></a></main><ui-nav/>`,
  styles: `section{display:grid;gap:10px;margin-bottom:8px} .btn{min-height:56px} offline-badge{display:block;margin-top:4px}`,
})
export class PlanPage {
  readonly total = CATALOG.length; readonly data = inject(Data); readonly plans = inject(Plans); private readonly router = inject(Router);
  create() { void this.router.navigate(['/preparar', this.plans.draft()], { queryParams: { nueva: 1 } }); }
}
