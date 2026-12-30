import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from './icon';
import type { IconName } from './icons';
import { OfflineBadge } from './offline-badge';

/** Una sesión preparada en una lista: su nombre, qué lleva y si le toca. */
@Component({
  selector: 'plan-row', imports: [Icon, OfflineBadge], changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'row', '[class.next]': 'next()' },
  template: `<ui-icon [name]="icon()"/><span>@if (next()) { <em>Te toca</em> }<b>{{ name() }}</b><small>{{ about() }}</small><offline-badge [id]="id()"/></span><ng-content/>`,
  styles: `:host{display:grid;gap:14px;width:100%} em{display:block;font-style:normal;font-size:.875rem;font-weight:700;color:var(--accent)} offline-badge{display:block;margin-top:4px}`,
})
export class PlanRow { readonly id = input.required<string>(); readonly name = input.required<string>(); readonly about = input(''); readonly icon = input<IconName>('list'); readonly next = input(false); }
