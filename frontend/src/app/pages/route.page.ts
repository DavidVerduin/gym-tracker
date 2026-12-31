import { ChangeDetectionStrategy, Component, inject, resource } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Routes } from '../core/routes';
import { Back } from '../ui/back';
import { RouteMap } from '../ui/route-map';

/** Una ruta grabada, en el mapa. */
@Component({
  selector: 'page-route', imports: [Back, RouteMap], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/sesiones"/><h1>Ruta</h1></header><main class="page">@if (route.value(); as r) { <route-map label="Mapa de la ruta" [spots]="r.spots"/> } @else if (!route.isLoading()) { <p class="panel">Esta ruta no está en este dispositivo.</p> }</main>`,
  styles: `route-map{height:62dvh;border-radius:20px}`,
})
export class RoutePage {
  private readonly routes = inject(Routes); private readonly id = inject(ActivatedRoute).snapshot.params['id'] as string;
  readonly route = resource({ loader: () => this.routes.get(this.id) });
}
