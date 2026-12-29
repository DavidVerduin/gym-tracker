import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { APK_URL } from '@shared/src/version.js';
import { Release } from '../core/release';
import { Icon } from './icon';

/** Aviso de versión nueva. `always`: también si ya se dijo «Ahora no», para poder encontrarla en Ajustes. */
@Component({
  selector: 'new-version', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (what(); as w) { <section class="panel" aria-labelledby="fresh"><h2 id="fresh">Hay una versión nueva</h2>
    <p class="muted">{{ w === 'apk' ? 'Es la ' + r.name() + '. Al terminar la descarga, ábrela: se instala encima y conserva todo lo que tienes.' : 'Se cambia en un momento y no se pierde nada.' }}</p>
    <div class="act">@if (!always()) { <button type="button" class="btn" (click)="r.skip()">Ahora no</button> }
      @if (w === 'apk') { <a class="btn primary" [href]="url" target="_blank" rel="noopener"><ui-icon name="download"/>Descargar</a> } @else { <button type="button" class="btn primary" (click)="r.update()"><ui-icon name="sync"/>Actualizar</button> }</div></section> }`,
  styles: `:host:empty{display:none} .act{flex-wrap:wrap} .act>*{flex:1 1 8rem}`,
})
export class NewVersion { readonly r = inject(Release); readonly url = APK_URL; readonly always = input(false); readonly what = computed(() => (this.always() ? this.r.fresh() : this.r.notice())); }
