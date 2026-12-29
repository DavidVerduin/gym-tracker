import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Exercise } from '@shared/src/exercises.js';
import { ExercisePhoto } from './exercise-photo';

/** Un ejercicio: su foto de fondo, que se funde en negro hacia el nombre. El texto no pasa de donde el velo deja de tapar, así que se lee con cualquier foto. */
@Component({
  selector: 'exercise-pill', imports: [ExercisePhoto], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<exercise-photo [x]="x()"/><i></i><span class="text"><b>{{ x().name }}</b><small><ng-content/></small></span>`,
  styles: `:host{position:relative;display:grid;align-items:center;width:100%;min-height:86px;border-radius:20px;overflow:hidden;background:var(--dark);color:var(--on-dark);text-align:left}
    exercise-photo,i{position:absolute;inset:0 0 0 38%} i{inset:0;background:linear-gradient(90deg,var(--dark) 36%,color-mix(in srgb,var(--dark) 70%,transparent) 64%,transparent 80%)}
    .text{position:relative;display:grid;gap:4px;width:64%;padding:10px 0 10px 20px} b{font:700 1.1875rem/1.12 var(--display);overflow-wrap:anywhere;hyphens:auto} small{font-size:.9375rem;line-height:1.25;color:var(--on-dark-muted);overflow-wrap:anywhere}`,
})
export class ExercisePill { readonly x = input.required<Exercise>(); }
