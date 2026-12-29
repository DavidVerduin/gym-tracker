import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATALOG } from '@shared/src/exercises.js';
import { Icon } from '../ui/icon';
import { Nav } from '../ui/nav';

/** Preparar lo que se va a entrenar. */
@Component({
  selector: 'page-plan', imports: [RouterLink, Icon, Nav], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Preparar</h1></header><main class="page"><a class="panel row" routerLink="/ejercicios"><ui-icon name="dumbbell"/><span><b>Ejercicios</b><small>Busca entre {{ total }} o crea los tuyos</small></span><ui-icon name="go"/></a></main><ui-nav/>`,
})
export class PlanPage { readonly total = CATALOG.length; }
