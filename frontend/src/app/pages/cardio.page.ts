import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { isCardio } from '@shared/src/cardio.js';
import { setsText } from '@shared/src/load.js';
import { doneOf } from '@shared/src/progress.js';
import { ago } from '@shared/src/when.js';
import { Data } from '../core/data';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { ExerciseList } from '../ui/exercise-list';
import { ExercisePill } from '../ui/exercise-pill';

/** Qué cardio se ha hecho: primero los de siempre, con lo de la última vez. */
@Component({
  selector: 'page-cardio', imports: [Back, ExerciseList, ExercisePill], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/"/><h1>Apuntar cardio</h1></header>@if (data.ready()) { <main class="page">
    @if (known().length) { <section aria-labelledby="known"><h2 id="known">Lo de siempre</h2><ul>@for (k of known(); track k.x.id) { <li><button type="button" (click)="go(k.x.id)"><exercise-pill [x]="k.x">{{ k.when }} · {{ k.text }}</exercise-pill></button></li> }</ul></section> }
    <section aria-labelledby="all"><h2 id="all">{{ known().length ? 'Otro' : '¿Qué has hecho?' }}</h2><exercise-list only="cardio" (pick)="go($event.id)"/></section></main> }`,
  styles: `section{display:grid;gap:10px;min-width:0} ul{list-style:none;padding:0;display:grid;gap:8px} li button{display:block;width:100%;padding:0;border:0;border-radius:20px;background:none}`,
})
export class CardioPage {
  readonly data = inject(Data); private readonly t = inject(Training); private readonly router = inject(Router);
  readonly known = computed(() => doneOf(this.t.sessions(), this.t.items(), this.t.by()).map((d) => ({ ...d, x: this.t.exercise(d.exercise) })).filter(({ x }) => isCardio(x.measure) && !x.archived).slice(0, 5).map(({ x, last }) => ({ x, when: ago(last, Date.now()), text: setsText(this.t.past(x.id)[0]?.rows ?? [], x.measure) })));
  go(id: string) { void this.router.navigate(['/cardio', id]); }
}
