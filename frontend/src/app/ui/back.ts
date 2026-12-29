import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { Icon } from './icon';

/** Vuelve a donde se estaba o, si se ha entrado directamente aquí, a la pantalla de la que cuelga esta. */
@Component({ selector: 'ui-back', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush, template: `<a class="btn icon" [attr.href]="to()" aria-label="Volver" (click)="back($event)"><ui-icon name="back"/></a>` })
export class Back {
  readonly to = input.required<string>(); private readonly location = inject(Location); private readonly router = inject(Router); private readonly before = !!this.router.currentNavigation()?.previousNavigation;
  /** Sin `routerLink`: iría primero a `to` y después atrás. */
  back(e: MouseEvent) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (this.before) this.location.back(); else void this.router.navigateByUrl(this.to()); }
}
