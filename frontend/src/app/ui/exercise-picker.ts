import { ChangeDetectionStrategy, Component, computed, inject, input, output, untracked } from '@angular/core';
import type { Exercise } from '@shared/src/exercises.js';
import { Exercises } from '../core/exercises';
import { Plans } from '../core/plans';
import type { View } from '../core/training';
import { ExerciseForm } from './exercise-form';
import { ExerciseList } from './exercise-list';
import { Icon } from './icon';

/** Elegir ejercicios, uno o varios seguidos. Tapa la pantalla de debajo hasta que se toca «Listo». */
@Component({
  selector: 'exercise-picker', imports: [ExerciseForm, ExerciseList, Icon], changeDetection: ChangeDetectionStrategy.OnPush, host: { role: 'dialog', 'aria-labelledby': 'picker-title', '(keydown.escape)': 'closed.emit()' },
  template: `<header class="bar"><h2 id="picker-title">Añadir ejercicios</h2><button type="button" class="btn icon" aria-label="Nuevo ejercicio" (click)="form.open()"><ui-icon name="plus"/></button><button type="button" class="btn primary" (click)="closed.emit()">Listo</button></header>
    <div class="body"><exercise-list [chosen]="chosen()" [offer]="offer()" (pick)="pick.emit($event)"/></div><exercise-form #form (saved)="made($event)"/>`,
  styles: `:host{position:fixed;inset:0;z-index:6;display:flex;flex-direction:column;background:var(--bg) var(--art,none) 0 0/cover;overflow:hidden} .bar{width:100%} h2{flex:1;min-width:0;overflow-wrap:anywhere;hyphens:auto} .body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;width:100%;max-width:720px;margin:0 auto;padding:0 16px calc(88px + var(--bottom))}`,
})
export class ExercisePicker {
  private readonly exercises = inject(Exercises); private readonly plans = inject(Plans); /** Los que ya están puestos. */ readonly cards = input<View[]>([]); readonly chosen = computed(() => new Set(this.cards().map((c) => c.item.exercise)));
  /** Se calcula una vez, al abrir: si cambiara con cada toque, la lista se movería bajo el dedo. */
  readonly offer = computed(() => untracked(() => this.plans.offer(this.cards()))); readonly pick = output<Exercise>(); readonly closed = output();
  made(id: string) { const x = this.exercises.get(id); if (x) this.pick.emit(x); }
}
