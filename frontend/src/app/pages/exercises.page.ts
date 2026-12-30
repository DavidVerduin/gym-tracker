import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { isCardio } from '@shared/src/cardio.js';
import { GEAR, MEASURES } from '@shared/src/exercises.js';
import { MUSCLES } from '@shared/src/muscles.js';
import { Data } from '../core/data';
import { Exercises } from '../core/exercises';
import { Toast } from '../core/toast';
import { Back } from '../ui/back';
import { ExerciseForm } from '../ui/exercise-form';
import { ExerciseList } from '../ui/exercise-list';
import { ExercisePhoto } from '../ui/exercise-photo';
import { Icon } from '../ui/icon';

/** Todos los ejercicios: buscar, ver uno, y crear o cambiar los propios. */
@Component({
  selector: 'page-exercises', imports: [Back, Icon, ExerciseList, ExerciseForm, ExercisePhoto], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/preparar"/><h1>Ejercicios</h1><button type="button" class="btn icon" aria-label="Nuevo ejercicio" (click)="form.open()"><ui-icon name="plus"/></button></header>
    <main class="page"><exercise-list (pick)="id.set($event.id); box.showModal()"/></main>
    <dialog #box aria-labelledby="detail-title">@if (x(); as x) { <exercise-photo [x]="x"/><h2 id="detail-title">{{ x.name }}</h2>
      <dl>@if (!cardio()) { <dt>Trabaja</dt><dd>{{ names(x.muscles) }}</dd>@if (x.secondary.length) { <dt>También</dt><dd>{{ names(x.secondary) }}</dd> }<dt>Material</dt><dd>{{ gear[x.gear] ?? x.gear }}</dd> }<dt>Se apunta</dt><dd>{{ measures[x.measure] }}</dd></dl>
      <div class="act">@if (x.own) { <button type="button" class="btn danger" (click)="archive(x.id)">Quitar</button><button type="button" class="btn" (click)="box.close(); form.open(x)">Cambiar</button> }<button type="button" class="btn primary" (click)="box.close()">Cerrar</button></div> }</dialog>
    <exercise-form #form (saved)="toast.show('Ejercicio guardado')"/>`,
  styles: `h1{flex:1} dialog exercise-photo{height:min(260px,36dvh);border-radius:16px;margin-bottom:14px} dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:12px 0 18px} dt{color:var(--muted)} dd{margin:0;font-weight:600}`,
})
export class ExercisesPage {
  readonly gear = GEAR; readonly measures = MEASURES; readonly toast = inject(Toast); private readonly data = inject(Data); private readonly exercises = inject(Exercises);
  private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box'); readonly id = signal(''); readonly x = computed(() => this.exercises.get(this.id())); readonly cardio = computed(() => isCardio(this.x()?.measure));
  names(l: string[]) { return l.map((m) => MUSCLES[m]).join(', '); }
  /** Deja de salir al buscar, pero lo entrenado con él se conserva. */
  async archive(id: string) {
    this.box().nativeElement.close(); const set = (archived: boolean) => this.toast.try(() => this.data.run([{ do: 'edit', id, changes: { archived } }]));
    if (await set(true)) this.toast.show('Ejercicio quitado', false, { name: 'Deshacer', run: () => void set(false) });
  }
}
