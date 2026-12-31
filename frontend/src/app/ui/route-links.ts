import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Routes } from '../core/routes';
import { Icon } from './icon';

/** Lleva a la ruta de lo que se grabó con el GPS. Si no hay ninguna en este dispositivo, no se ve nada. */
@Component({
  selector: 'route-links', imports: [Icon, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush, host: { '[hidden]': '!l().length' },
  template: `@for (id of l(); track id) { <a [routerLink]="['/ruta', id]"><ui-icon name="here"/>{{ l().length > 1 ? 'Ver la ruta ' + ($index + 1) : 'Ver la ruta' }}</a> }`,
  styles: `:host:not([hidden]){display:flex;flex-wrap:wrap;gap:0 16px} a{display:inline-flex;align-items:center;gap:6px;min-height:44px;color:var(--accent);font-weight:600;font-size:.9375rem;text-decoration:none} ui-icon{width:18px;height:18px}`,
})
export class RouteLinks { readonly rows = input.required<{ id?: string | null }[]>(); private readonly routes = inject(Routes); readonly l = computed(() => this.rows().flatMap((r) => (r.id && this.routes.ids().has(r.id) ? [r.id] : []))); }
