import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, output, viewChild } from '@angular/core';
import { Training } from '../core/training';

const day = new Intl.DateTimeFormat('es-ES', { weekday: 'long' }), hour = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
/** Pregunta por una sesión en la que hace horas que no se apunta nada. */
@Component({
  selector: 'ui-forgotten', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="idle-title" (cancel)="t.keep()"><h2 id="idle-title">¿Sigues entrenando?</h2>
    <p>{{ t.series() ? 'Lo último que apuntaste fue el ' + at() + '. Si ya terminaste, la sesión se guarda con esa hora.' : 'Empezaste esta sesión el ' + at() + ' y no hay nada apuntado.' }}</p>
    <div class="act"><button type="button" class="btn" (click)="t.keep()">Sigo entrenando</button><button type="button" class="btn primary" (click)="finish.emit()">{{ t.series() ? 'Terminarla' : 'Descartarla' }}</button></div></dialog>`,
  styles: `p{margin:10px 0 18px}`,
})
export class Forgotten {
  readonly t = inject(Training); readonly finish = output(); readonly at = computed(() => `${day.format(this.t.lastAt())} a las ${hour.format(this.t.lastAt())}`); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  constructor() { effect(() => { const d = this.box().nativeElement, on = this.t.forgotten(); if (on && !d.open) d.showModal(); else if (!on && d.open) d.close(); }); }
}
