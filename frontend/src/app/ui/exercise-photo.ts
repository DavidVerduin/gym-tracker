import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { isCardio } from '@shared/src/cardio.js';
import type { Exercise } from '@shared/src/exercises.js';
import { Photos } from '../core/photos';
import { BodyFigure } from './body-figure';
import { CardioFigure } from './cardio-figure';

/** La foto del ejercicio o, si no la hay, un dibujo: de los músculos que trabaja o, si es cardio, de su tipo. */
@Component({
  selector: 'exercise-photo', imports: [BodyFigure, CardioFigure], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (url(); as u) { <img [src]="u" alt=""> } @else if (cardio(); as k) { <cardio-figure [kind]="k"/> } @else { <body-figure [focus]="x().muscles[0]" [level]="level()"/> }`,
  styles: `:host{--accent:var(--glow);--figure:var(--dark-figure);display:block;overflow:hidden;background:var(--dark)} img,body-figure,cardio-figure{display:block;width:100%;height:100%} img{object-fit:cover}`,
})
export class ExercisePhoto {
  private readonly photos = inject(Photos); readonly x = input.required<Exercise>();
  private readonly source = computed(() => { const p = this.x().photo; return p ? this.photos.url(p) : null; }); readonly url = computed(() => this.source()?.() ?? null);
  readonly cardio = computed(() => { const m = this.x().measure; return isCardio(m) ? m : null; });
  readonly level = computed(() => Object.fromEntries([...this.x().secondary.map((m) => [m, 1]), ...this.x().muscles.map((m) => [m, 2])]));
}
