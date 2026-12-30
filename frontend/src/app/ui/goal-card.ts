import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { loadText } from '@shared/src/load.js';
import { dueEnd } from '@shared/src/goals.js';
import { Goals, type GoalView } from '../core/goals';
import { Training } from '../core/training';
import { Icon } from './icon';

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }), number = new Intl.NumberFormat('es-ES');
/** Una meta y cuánto se lleva. Al tocarla se cambia. */
@Component({
  selector: 'goal-card', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush, host: { class: 'panel' },
  template: `<button type="button" class="row" (click)="edit.emit(false)"><span><b>{{ v().text }}</b><small>{{ about() }}</small>@if (when()) { <small [class.late]="v().state === 'late'">{{ when() }}</small> }</span>@if (v().state === 'met') { <ui-icon name="check"/> } @else { <ui-icon name="go"/> }</button>
    @if (v().state !== 'closed') { <div class="bar" role="meter" aria-label="Avance" aria-valuemin="0" aria-valuemax="100" [attr.aria-valuenow]="percent()" [attr.aria-valuetext]="percent() + ' %'"><i [class.met]="v().state === 'met'" [style.width.%]="percent()"></i></div> }
    @if (v().state === 'late') { <div class="act"><button type="button" class="btn" (click)="goals.close(v().goal.id)">Cerrar</button><button type="button" class="btn primary" (click)="edit.emit(true)">Ampliar</button></div> }`,
  styles: `:host{gap:10px} .row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;width:100%;min-height:44px;padding:0;border:0;background:none;text-align:left} .late{color:var(--bad);font-weight:600} .row ui-icon[name=check]{color:var(--ok)} .bar{height:8px;padding:0;border-radius:99px;background:var(--raised);overflow:hidden;margin:0;max-width:none} i{display:block;height:100%;border-radius:99px;background:var(--accent)} .met{background:var(--ok)}`,
})
export class GoalCard {
  readonly goals = inject(Goals); private readonly t = inject(Training); readonly v = input.required<GoalView>(); /** Cierto si es para darle más plazo. */ readonly edit = output<boolean>();
  /** Hacia abajo: el 100 % es solo para las conseguidas. */
  readonly percent = computed(() => Math.floor(this.v().ratio * 100));
  readonly about = computed(() => {
    const { goal: g, state, best, hits, value, streak } = this.v();
    if (g.type === 'mark') return hits[0] ? `Conseguida el ${day.format(hits[0].at)}` : best ? `Lo más cerca: ${loadText(best, this.t.exercise(g.exercise ?? '').measure)}` : 'Aún no lo has hecho';
    const n = hits.length, weeks = n ? `${n === 1 ? '1 semana conseguida' : `${n} semanas conseguidas`}${streak > 1 && state !== 'closed' ? `, ${streak} seguidas` : ''}` : '';
    return [state === 'open' || state === 'met' ? `${number.format(value)} de ${g.count}${g.type === 'cardio' ? ' minutos' : ''} esta semana` : '', weeks].filter(Boolean).join(' · ') || 'Ninguna semana conseguida';
  });
  readonly when = computed(() => { const { goal: g, state } = this.v(); return state === 'closed' ? `Cerrada el ${day.format(g.closed!)}` : !g.due || (state === 'met' && g.type === 'mark') ? '' : `${state === 'late' ? 'Venció el' : 'Hasta el'} ${day.format(dueEnd(g.due) - 1)}`; });
}
