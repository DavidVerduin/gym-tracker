import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Data } from '../core/data';
import { Plans } from '../core/plans';
import { Icon } from './icon';

/** Si una sesión preparada ya tiene aquí todas sus imágenes o le falta alguna. Sin cuenta no dice nada: no hay de dónde traerlas. */
@Component({
  selector: 'offline-badge', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (n(); as n) { @if (n.have === n.total) { <span class="ok"><ui-icon name="check"/>Lista sin conexión</span> } @else if (wait()) { <span><ui-icon name="offline"/>{{ n.total - n.have === 1 ? 'Falta 1 imagen' : 'Faltan ' + (n.total - n.have) + ' imágenes' }}: se descargarán con conexión</span> } @else { <span><ui-icon name="download"/>Descargando imágenes: {{ n.have }} de {{ n.total }}</span> } }`,
  styles: `span{display:inline-flex;align-items:center;gap:6px;font-size:.875rem;font-weight:600;line-height:1.25;color:var(--muted)} ui-icon{width:18px;height:18px;flex:none} .ok{color:var(--ok)}`,
})
export class OfflineBadge {
  private readonly plans = inject(Plans); private readonly data = inject(Data); readonly id = input.required<string>();
  readonly n = computed(() => this.plans.images(this.id())); readonly wait = computed(() => !['ok', 'busy'].includes(this.data.state()));
}
