import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Data } from '../core/data';
import { Icon } from './icon';

/** Dónde está lo apuntado. Discreto, pero lo que falta por subir se ve siempre. Al tocarlo lleva a la cuenta. */
@Component({
  selector: 'sync-badge', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" (click)="router.navigateByUrl('/cuenta')"><ui-icon [name]="icon()"/><span>{{ text() }}</span></button>`,
  styles: `button{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;min-width:44px;padding:0 6px;margin:-8px -6px -4px;border:0;background:none;font-size:.875rem;font-weight:600;text-align:left;line-height:1.2}`,
})
export class SyncBadge {
  readonly d = inject(Data); readonly router = inject(Router);
  readonly text = computed(() => {
    const n = this.d.pending(), up = n ? `${n} por subir` : '';
    switch (this.d.state()) {
      case 'local': return 'Solo en este dispositivo';
      case 'offline': return up ? `Sin conexión · ${up}` : 'Sin conexión';
      case 'login': return up ? `Vuelve a entrar · ${up}` : 'Vuelve a entrar';
      case 'update': return up ? `Actualiza la app · ${up}` : 'Actualiza la app';
      case 'error': return up || 'No se ha podido sincronizar';
      default: return up || (this.d.ready() ? 'Al día' : 'Abriendo…');
    }
  });
  readonly icon = computed(() => (this.d.rejected() ? 'alert' : { local: 'device', offline: 'offline', login: 'user', update: 'alert', error: 'alert', busy: 'cloud', ok: 'cloud' }[this.d.state()]));
}
