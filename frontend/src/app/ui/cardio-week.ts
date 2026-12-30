import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { CardioWeek } from '@shared/src/cardio-progress.js';
import { Icon } from './icon';

const DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], LETTERS = 'LMXJVSD';
/** El cardio de la semana: minutos, días y lo recorrido de cada forma. */
@Component({
  selector: 'cardio-week', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section class="panel" aria-labelledby="cardio-week"><h2 id="cardio-week">Cardio de esta semana</h2>
    <dl><div><dt>{{ minutes() === 1 ? 'minuto' : 'minutos' }}</dt><dd>{{ minutes() }}</dd></div><div><dt>{{ w().days === 1 ? 'día' : 'días' }}</dt><dd>{{ w().days }}</dd></div>@for (d of w().dist; track d.way) { <div><dt>{{ d.way }}</dt><dd>{{ d.value }}</dd></div> }</dl>
    <ul aria-label="Minutos de cada día">@for (d of days(); track d.name) { <li><span class="sr">{{ d.name }}: {{ d.n }} minutos</span><span aria-hidden="true">{{ d.n || '' }}</span><i [class.none]="!d.n" [style.height.px]="d.tall"></i><b aria-hidden="true">{{ d.letter }}</b></li> }</ul>
    @if (w().unknown; as n) { <p class="muted">{{ n === 1 ? 'En un cardio falta el tiempo' : 'En ' + n + ' cardios falta el tiempo' }}, así que en realidad son más minutos.</p> }
    @if (offer()) { <button type="button" class="btn" (click)="goal.emit()"><ui-icon name="plus"/>Poner una meta de minutos</button> }</section>`,
  styles: `dl{display:flex;flex-wrap:wrap;gap:10px 28px} dl div{display:flex;flex-direction:column-reverse;justify-content:flex-end} dd{margin:0;font:700 1.75rem/1.2 var(--display)} dt{color:var(--muted);font-size:.875rem}
    ul{list-style:none;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin:0;padding:0} li{position:relative;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;min-width:0;font-size:.8125rem;font-variant-numeric:tabular-nums} i{width:100%;max-width:36px;border-radius:4px 4px 0 0;background:var(--accent)} .none{border-radius:0;background:var(--line)} b{color:var(--muted);font-weight:600} .btn{min-height:52px}`,
})
export class CardioWeekCard {
  readonly w = input.required<CardioWeek>(); /** Si no hay ya una meta de minutos. */ readonly offer = input(false); readonly goal = output<void>(); readonly minutes = computed(() => Math.floor(this.w().secs / 60));
  readonly days = computed(() => { const { per } = this.w(), top = Math.max(...per); return per.map((s, i) => ({ name: DAYS[i], letter: LETTERS[i], n: s ? Math.max(1, Math.floor(s / 60)) : 0, tall: s ? Math.max(6, (64 * s) / top) : 2 })); });
}
