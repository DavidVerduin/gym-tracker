import { NgTemplateOutlet } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { clock, distText, isCardio, isSteady, totals } from '@shared/src/cardio.js';
import { isReady, loadText, setsText, stepOf, type Field } from '@shared/src/load.js';
import type { Change } from '@shared/client/engine.js';
import type { Load, Row } from '@shared/src/plan.js';
import { addRow, change, removeRow, unlog, type Past } from '@shared/src/training.js';
import type { Source } from '../core/panels';
import { Training, type View } from '../core/training';
import { CardioFields } from './cardio-fields';
import { Icon } from './icon';
import { RouteLinks } from './route-links';
import { Stepper } from './stepper';

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
/** La ficha para apuntar un ejercicio, o para prepararlo. Ocupa el sitio de la lista: el cronómetro y la música siguen a la vista. */
@Component({
  selector: 'exercise-sheet', imports: [CardioFields, Icon, NgTemplateOutlet, RouteLinks, Stepper], changeDetection: ChangeDetectionStrategy.OnPush, host: { role: 'dialog', 'aria-labelledby': 'sheet-title', '(keydown.escape)': 'closed.emit()' },
  template: `<header><div><h2 id="sheet-title">{{ c().x.name }}</h2><p>{{ past()[0] ? 'Última vez: ' + sets(past()[0]) : 'Es la primera vez que lo haces' }}</p></div>
      <button type="button" class="h" [attr.aria-pressed]="history()" (click)="history.set(!history())"><ui-icon name="history"/>Histórico</button><button type="button" #x aria-label="Cerrar" (click)="closed.emit()"><ui-icon name="close"/></button></header>
    @if (history()) { <ol aria-label="Últimas sesiones">@for (p of past().slice(0, 8); track p.item.id) { <li><span>{{ date(p) }}</span><b>{{ sets(p) }}<route-links [rows]="p.rows"/></b><i aria-hidden="true" [style.width.%]="wide(p)"></i></li> } @empty { <li class="muted">Aquí saldrá lo que hagas en cada sesión.</li> }</ol> }
    @else { @if (cardio()) { <route-links [rows]="c().rows"/><cardio-fields [c]="c()" [rows]="rows()" [all]="pick() === -1" [past]="past()" [act]="act"><ng-container [ngTemplateOutlet]="chips"/></cardio-fields> } @else { <ng-container [ngTemplateOutlet]="chips"/> }
      <ng-template #chips><div class="chips" role="group" [attr.aria-label]="cardio() ? 'Qué vueltas cambias' : 'Qué series cambias'"><button type="button" [attr.aria-pressed]="pick() === -1" (click)="pick.set(-1)"><b>Todas</b></button>
        @for (r of c().rows; track $index; let i = $index) { <button type="button" [class.ok]="r.id" [attr.aria-pressed]="pick() === i" (click)="pick.set(i)"><b><span class="sr">{{ cardio() ? 'Vuelta' : 'Serie' }} </span>{{ i + 1 }}@if (r.id) { <ui-icon name="check"/><span class="sr">hecha</span> }</b>{{ small(r) }}</button> }
        @if (!cardio()) { <button type="button" aria-label="Añadir una serie" (click)="add()"><ui-icon name="plus"/></button> }</div></ng-template>
      @if (!cardio()) { @if (weighs()) { <ui-stepper field="weight" label="Peso" [note]="c().x.measure === 'weight' ? 'kg' : 'kg añadidos'" [value]="value('weight')" [mixed]="mixed('weight')" [empty]="c().x.measure !== 'weight'" (step)="by('weight', $event)" (put)="put('weight', $event)"/> }
      @if (c().x.measure === 'time') { <ui-stepper field="secs" label="Tiempo" note="segundos" [value]="value('secs')" [mixed]="mixed('secs')" (step)="by('secs', $event)" (put)="put('secs', $event)"/> }
      @else { <ui-stepper field="reps" label="Repeticiones" note="por serie" [value]="value('reps')" [mixed]="mixed('reps')" (step)="by('reps', $event)" (put)="put('reps', $event)"/> }
      <ui-stepper field="rest" label="Descanso" note="segundos" [value]="c().item.rest" [empty]="true" (step)="rest($event)" (put)="setRest($event)"/>
      @if (!weighs()) { <button type="button" class="more" (click)="extra.set(true)"><ui-icon name="plus"/>Añadir peso</button> } }
      <div class="act">@if (pick() >= 0 && c().rows.length > least()) { <button type="button" class="btn" (click)="remove()">Quitar {{ cardio() ? 'vuelta' : 'serie' }}</button> } @else if (pick() < 0) { <button type="button" class="btn icon" aria-label="Quitar ejercicio" (click)="drop()"><ui-icon name="trash"/></button> }@if (planning()) { <button type="button" class="btn primary" (click)="closed.emit()">Listo</button> } @else { <button type="button" class="btn primary" [class.done]="done()" [disabled]="!done() && !ready()" (click)="mark()">{{ label() }}</button> }</div> }`,
  styles: `:host{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;gap:10px;padding:10px 16px 12px;overflow-y:auto;overscroll-behavior:contain;scroll-padding-bottom:80px;background:var(--surface);animation:up .18s ease-out} @keyframes up{from{transform:translateY(40px);opacity:0}}
    header{display:flex;flex-wrap:wrap;align-items:center;gap:8px} header div{flex:1 1 9rem;min-width:0} h2{font-size:1.375rem;overflow-wrap:anywhere;hyphens:auto} header p{font-size:.875rem;color:var(--muted);overflow-wrap:anywhere} header button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:44px;min-height:44px;padding:0;border:0;border-radius:12px;background:var(--raised);font-weight:600;font-size:.9375rem} .h{padding:0 12px!important} .h[aria-pressed=true]{background:var(--text);color:var(--bg)}
    .chips{position:relative;display:flex;gap:6px;overflow-x:auto;flex:none;padding:3px;margin:0 -3px} .chips button{flex:1 0 54px;min-height:54px;padding:0 6px;border:0;border-radius:14px;background:var(--raised);color:var(--muted);font-size:.8125rem;font-weight:600;white-space:nowrap} .chips b{display:flex;align-items:center;justify-content:center;gap:2px;font:700 1rem/1.2 var(--display);color:var(--text)} .chips .ok b{color:var(--ok)} .chips b ui-icon{width:15px;height:15px} .chips [aria-pressed=true]{box-shadow:0 0 0 3px var(--accent)}
    .more{display:inline-flex;align-items:center;gap:8px;align-self:start;min-height:44px;padding:0 4px;border:0;background:none;color:var(--accent);font-weight:600}
    .act{position:sticky;bottom:-12px;margin:auto 0 -12px;padding:6px 0 12px;background:var(--surface);flex-wrap:wrap} .act .btn{flex:1 1 7rem;min-height:54px} .act .btn.icon{flex:none;width:54px} .act .primary{flex-grow:2} .act .done{background:var(--ok);color:var(--surface)}
    @media(max-height:720px){:host{gap:6px;padding-top:6px} ui-stepper{--tall:48px} .chips button,.act .btn{min-height:48px}}
    ol{list-style:none;padding:4px 0;display:grid;gap:14px} li{display:grid;grid-template-columns:4rem minmax(0,1fr);gap:4px 10px;font-size:.9375rem} li span{color:var(--muted)} li.muted{display:block} li b{overflow-wrap:anywhere} li i{grid-column:2;height:8px;border-radius:9px;background:var(--line)} li:first-child i{background:var(--accent)}`,
})
export class ExerciseSheet {
  private readonly t = inject(Training); readonly c = input.required<View>(); readonly closed = output(); /** De qué lista es: si no se dice, de la sesión en marcha. */ readonly from = input<Pick<Source, 'card' | 'drop' | 'past' | 'mark'>>(this.t); readonly planning = input(false); readonly history = signal(false); private readonly x = viewChild.required<ElementRef<HTMLButtonElement>>('x');
  /** Qué series se cambian: la que diga el número, o todas con -1. Si la elegida desaparece, todas. */
  readonly pick = linkedSignal<number, number>({ source: () => this.c().rows.length, computation: (n, old) => (old && old.value < n ? old.value : -1) });
  readonly rows = computed(() => (this.pick() < 0 ? this.c().rows : [this.c().rows[this.pick()]]));
  readonly past = computed(() => this.from().past(this.c().item.exercise)); readonly extra = signal(false); readonly weighs = computed(() => this.c().x.measure === 'weight' || this.extra() || this.c().rows.some((r) => r.weight !== null));
  readonly done = computed(() => this.rows().every((r) => r.id)); readonly ready = computed(() => this.rows().every((r) => r.id || isReady(r, this.c().x.measure)));
  readonly cardio = computed(() => isCardio(this.c().x.measure)); private readonly steady = computed(() => this.cardio() && isSteady(this.c().rows)); /** Con menos vueltas ya no serían intervalos. */ readonly least = computed(() => (this.cardio() && !this.c().rows[0].legs?.includes('+') ? 2 : 1));
  readonly label = computed(() => { const i = this.pick(), all = i < 0; if (this.cardio()) return !this.done() && !this.ready() ? 'Pon la distancia o el tiempo' : this.steady() ? (this.done() ? 'Hecho' : 'Marcar como hecho') : all ? (this.done() ? 'Todas hechas' : 'Marcar todas las vueltas') : this.done() ? `Vuelta ${i + 1} hecha` : `Marcar vuelta ${i + 1} hecha`; return this.done() ? (all ? 'Todas hechas' : `Serie ${i + 1} hecha`) : !this.ready() ? (this.c().x.measure === 'weight' ? 'Pon el peso y las repeticiones' : 'Pon cuánto has hecho') : all ? 'Marcar todas hechas' : `Marcar serie ${i + 1} hecha`; });
  constructor() { afterNextRender(() => this.x().nativeElement.focus({ preventScroll: true })); }

  small(r: Load) { if (this.cardio()) { const t = totals([r.legs]); return t.secs && !t.noSecs ? clock(t.secs) : t.dist ? distText(t.dist, this.c().x.measure) : '—'; } return this.c().x.measure === 'weight' && r.weight !== null ? loadText(r, 'weight').replace(' kg × ', '×') : `${(this.c().x.measure === 'time' ? r.secs : r.reps) ?? '—'}${this.c().x.measure === 'time' && r.secs !== null ? ' s' : ''}`; }
  sets(p: Past) { return setsText(p.rows, this.c().x.measure); }
  date(p: Past) { return day.format(p.session.start); }
  private readonly top = (p: Past) => { if (!this.cardio()) return this.most(p); const t = totals(p.rows.map((r) => r.legs)), far = this.past().slice(0, 8).every((x) => totals(x.rows.map((r) => r.legs)).dist); return far ? t.dist : t.secs; };
  private readonly most = (p: Past) => Math.max(...p.rows.map((r) => (this.c().x.measure === 'weight' ? r.weight : this.c().x.measure === 'time' ? r.secs : r.reps) ?? 0));
  wide(p: Past) { return (100 * this.top(p)) / Math.max(1, ...this.past().slice(0, 8).map(this.top)); }
  value(f: Field) { return this.rows()[0][f]; }
  mixed(f: Field) { return this.rows().some((r) => r[f] !== this.rows()[0][f]); }

  /** Cada cambio parte de cómo está el ejercicio cuando le toca guardarse. */
  readonly act = (build: (c: View, rows: Row[]) => Change[], text?: string) => { const id = this.c().item.id, i = this.pick(); return this.t.act(() => { const c = this.from().card(id); return c ? build(c, i < 0 ? c.rows : c.rows.slice(i, i + 1)) : []; }, text); };
  by(f: Field, k: number) { const n = k * stepOf(f, this.c().x.gear); void this.act((c, rows) => change(c, rows, f, (v) => Math.max(0, (v ?? 0) + n))); }
  put(f: Field, v: number | null) { void this.act((c, rows) => change(c, rows, f, () => v)); }
  rest(k: number) { void this.act((c) => [{ do: 'edit', id: c.item.id, changes: { rest: Math.min(3600, Math.max(0, (c.item.rest ?? 60) + k * stepOf('rest', ''))) } }]); }
  setRest(rest: number | null) { void this.act((c) => [{ do: 'edit', id: c.item.id, changes: { rest } }]); }
  mark() { if (this.done()) void this.act((c, rows) => unlog(c, rows), this.steady() ? 'Desmarcado' : `${this.cardio() ? 'Vuelta' : 'Serie'}${this.pick() < 0 ? 's desmarcadas' : ' desmarcada'}`); else { const i = this.pick(); void this.from().mark?.(this.c().item.id, (c) => (i < 0 ? c.rows : c.rows.slice(i, i + 1))); } }
  drop() { this.closed.emit(); void this.from().drop(this.c().item.id); }
  async add() { if (await this.act((c) => addRow(c))) this.pick.set(this.from().card(this.c().item.id)!.rows.length - 1); }
  async remove() { await this.act((c, [r]) => removeRow(c, r), this.cardio() ? 'Vuelta quitada' : 'Serie quitada'); this.pick.set(-1); }
}
