import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { readValue, showValue, type Field } from '@shared/src/load.js';
import { Icon } from './icon';

/** Un número con «−» y «+», que también se puede escribir. Si lo escrito no se entiende, vuelve a lo que había. */
@Component({
  selector: 'ui-stepper', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label [attr.for]="'f-' + field()">{{ label() }}<small>{{ note() }}</small></label>
    <button type="button" [attr.aria-label]="'Menos ' + label().toLowerCase()" (click)="step.emit(-1)"><ui-icon name="minus"/></button>
    <input [id]="'f-' + field()" [attr.inputmode]="field() === 'weight' ? 'decimal' : 'numeric'" autocomplete="off" enterkeyhint="done" [value]="text()" [placeholder]="mixed() ? 'varios' : '—'" (focus)="all($any($event.target))" (keydown.enter)="$any($event.target).blur()" (change)="read($any($event.target))">
    <button type="button" [attr.aria-label]="'Más ' + label().toLowerCase()" (click)="step.emit(1)"><ui-icon name="plus"/></button>`,
  styles: `:host{display:grid;grid-template-columns:minmax(0,1fr) 54px 84px 54px;align-items:center;gap:8px} label{font-weight:600;overflow-wrap:anywhere} small{display:block;font-size:.8125rem;color:var(--muted);font-weight:500}
    button{display:grid;place-items:center;min-height:var(--tall,54px);padding:0;border:0;border-radius:16px;background:var(--raised)} input{width:100%;min-height:var(--tall,54px);padding:0;border:0;border-radius:12px;background:none;text-align:center;font:800 1.875rem var(--display)} input::placeholder{font-size:1rem}`,
})
export class Stepper {
  readonly field = input.required<Field | 'rest' | 'count'>(); readonly label = input.required<string>(); readonly note = input(''); readonly value = input<number | null | undefined>(null); readonly mixed = input(false); readonly empty = input(false);
  readonly step = output<number>(); readonly put = output<number | null>(); readonly text = computed(() => (this.mixed() ? '' : showValue(this.value(), this.field())));
  /** Al tocar la cifra se selecciona entera, para escribir encima. Un instante después: Safari, al levantar el dedo, quitaría la selección. */
  all(i: HTMLInputElement) { i.select(); setTimeout(() => { if (document.activeElement === i && i.value === this.text()) i.select(); }); }
  read(i: HTMLInputElement) { const v = readValue(i.value, this.field()); if (v === undefined || (v === null && !this.empty())) i.value = this.text(); else { i.value = showValue(v, this.field()); this.put.emit(v); } }
}
