import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Icon } from './icon';

/** Vuelve a donde se estaba o, si se ha entrado directamente aquí, a la pantalla de la que cuelga esta. */
@Component({ selector: 'ui-back', imports: [RouterLink, Icon], changeDetection: ChangeDetectionStrategy.OnPush, template: `<a class="btn icon" [routerLink]="to()" aria-label="Volver" (click)="back($event)"><ui-icon name="back"/></a>` })
export class Back {
  readonly to = input.required<string>(); private readonly location = inject(Location); private readonly before = !!inject(Router).currentNavigation()?.previousNavigation;
  back(e: Event) { if (this.before) { e.preventDefault(); e.stopImmediatePropagation(); this.location.back(); } }
}
