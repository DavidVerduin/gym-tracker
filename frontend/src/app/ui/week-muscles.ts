import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MUSCLES } from '@shared/src/muscles.js';
import { Week, type Muscle } from '../core/week';
import { BodyFigure } from './body-figure';

const number = new Intl.NumberFormat('es-ES'), series = (n: number) => `${number.format(n)} ${n === 1 ? 'serie' : 'series'}`;
const rest = (x: Muscle) => [x.done ? `${number.format(x.done)} ${x.done === 1 ? 'hecha' : 'hechas'}` : '', x.ahead ? `${number.format(x.ahead)} ${x.ahead === 1 ? 'prevista' : 'previstas'}` : ''].filter(Boolean).join(' y ');
/** El cuerpo con lo que trabaja una sesión y lo del resto de la semana. El texto dice lo mismo que los colores. */
@Component({
  selector: 'week-muscles', imports: [BodyFigure], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<h2 id="muscles">Músculos de la semana</h2><div class="both"><body-figure side="front" [level]="level()"/><body-figure side="back" [level]="level()"/></div>
    @for (g of groups(); track g.key) { <section [attr.aria-labelledby]="'m-' + g.key"><h3 [id]="'m-' + g.key"><i [class]="g.key"></i>{{ g.title }}</h3><ul>@for (x of g.list; track x.m) { <li [attr.data-m]="x.m"><b>{{ names[x.m] }}</b>@if (x.note) { {{ x.note }} }</li> }</ul></section> }
    <p class="muted">Cada serie cuenta entera para los músculos principales y media para los que ayudan.</p>`,
  styles: `:host{display:grid;gap:14px} .both{display:grid;grid-template-columns:1fr 1fr;gap:12px;max-width:340px;width:100%;margin:0 auto} body-figure{aspect-ratio:1000/2230} section{display:grid;gap:4px} h3{display:flex;align-items:center;gap:8px;font:700 1rem/1.25 var(--display)} ul{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:2px 16px} li{overflow-wrap:anywhere;min-width:0} .muted{font-size:.875rem}
    i{flex:none;width:16px;height:16px;border-radius:5px;background:var(--figure)} .here{background:var(--accent)} .other{background:color-mix(in srgb,var(--accent) 55%,var(--figure))}`,
})
export class WeekMuscles {
  readonly week = input.required<Muscle[]>(); private readonly w = inject(Week); readonly names = MUSCLES;
  readonly level = computed(() => Object.fromEntries(this.week().map((x) => [x.m, x.here ? 2 : x.total ? 1 : 0])));
  readonly groups = computed(() => {
    const l = this.week(), gone = new Set(this.w.missing(l)), of = (key: string, title: string, on: (x: Muscle) => boolean, note: (x: Muscle) => string = () => '') => ({ key, title, list: l.filter(on).map((x) => ({ m: x.m, note: note(x) })) });
    return [
      of('here', 'En esta sesión', (x) => x.here > 0, (x) => `${series(x.here)}${x.total > x.here ? ` (${number.format(x.total)} en la semana)` : ''}`), of('other', 'Otros días de esta semana', (x) => !x.here && x.total > 0, rest),
      of('missing', 'Faltan esta semana', (x) => gone.has(x.m)), of('none', 'Sin series, y no los vigilas', (x) => !x.here && !x.total && !gone.has(x.m)),
    ].filter((g) => g.list.length);
  });
}
