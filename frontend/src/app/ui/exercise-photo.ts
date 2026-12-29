import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { Exercise } from '@shared/src/exercises.js';
import { Photos } from '../core/photos';
import { BodyFigure } from './body-figure';

/** La foto del ejercicio o, si no la hay, un dibujo de los músculos que trabaja. */
@Component({
  selector: 'exercise-photo', imports: [BodyFigure], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (url(); as u) { <img [src]="u" alt=""> } @else { <body-figure [focus]="x().muscles[0]" [level]="level()"/> }`,
  styles: `:host{--accent:var(--glow);--figure:var(--dark-figure);display:block;overflow:hidden;background:var(--dark)} img,body-figure{display:block;width:100%;height:100%} img{object-fit:cover}`,
})
export class ExercisePhoto {
  private readonly photos = inject(Photos); readonly x = input.required<Exercise>();
  private readonly source = computed(() => { const p = this.x().photo; return p ? this.photos.url(p) : null; }); readonly url = computed(() => this.source()?.() ?? null);
  readonly level = computed(() => Object.fromEntries([...this.x().secondary.map((m) => [m, 1]), ...this.x().muscles.map((m) => [m, 2])]));
}
