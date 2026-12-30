import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Data, type SyncState } from '../core/data';
import { Icon } from './icon';

const BAD: Partial<Record<SyncState, string>> = { login: 'Vuelve a entrar', update: 'Actualiza la app', wait: 'El servidor está por actualizar', error: 'No se ha podido sincronizar' };
/** Avisa solo si la sincronización falla y hay que hacer algo; estar sin conexión es lo normal en el gimnasio. Al tocarlo lleva a la cuenta, donde está el estado completo. */
@Component({
  selector: 'sync-badge', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (text()) { <button type="button" (click)="router.navigateByUrl('/cuenta')"><ui-icon [name]="d.state() === 'login' ? 'user' : 'alert'"/><span>{{ text() }}</span></button> }`,
  styles: `button{display:inline-flex;align-items:center;gap:.4rem;min-height:44px;min-width:44px;padding:0 6px;margin:-8px -6px -4px;border:0;background:none;font-size:.875rem;font-weight:600;text-align:left;line-height:1.2}`,
})
export class SyncBadge {
  readonly d = inject(Data); readonly router = inject(Router);
  readonly text = computed(() => { const n = this.d.pending(), bad = BAD[this.d.state()] ?? (this.d.rejected() ? 'Hay cambios sin aceptar' : ''); return bad && n ? `${bad} · ${n} por subir` : bad; });
}
