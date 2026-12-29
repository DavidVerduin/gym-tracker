import { ChangeDetectionStrategy, Component, ElementRef, inject, viewChild } from '@angular/core';
import { MUSCLES } from '@shared/src/muscles.js';
import { Week } from '../core/week';

/** Elegir qué músculos vigila el aviso de la semana. Se guarda con cada toque. */
@Component({
  selector: 'muscle-watch', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="watch"><h2 id="watch">Músculos que vigilar</h2><p class="muted">Al preparar una sesión te avisa si alguno de estos se queda sin trabajar esa semana. El análisis también mira solo estos.</p>
    <div class="chips">@for (m of muscles; track m[0]) { <button type="button" class="chip" [attr.aria-pressed]="week.watch().includes(m[0])" (click)="week.toggle(m[0])">{{ m[1] }}</button> }</div>
    <div class="act"><button type="button" class="btn primary" (click)="box.close()">Listo</button></div></dialog>`,
  styles: `dialog[open]{display:grid;gap:14px} .chips{display:flex;flex-wrap:wrap;gap:8px}`,
})
export class MuscleWatch {
  readonly week = inject(Week); readonly muscles = Object.entries(MUSCLES); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  open() { this.box().nativeElement.showModal(); }
}
