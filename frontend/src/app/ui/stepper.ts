import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { readLeg, showLeg, type Cardio, type LegField } from '@shared/src/cardio.js';
import { readValue, showValue, type Field } from '@shared/src/load.js';
import { Icon } from './icon';

/** Un número con «−» y «+», que también se puede escribir. Si lo escrito no se entiende, vuelve a lo que había. */
@Component({
  selector: 'ui-stepper', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label [attr.for]="'f-' + field()">{{ label() }}<small>{{ note() }}</small></label>
    <button type="button" [attr.aria-label]="'Menos ' + label().toLowerCase()" (click)="step.emit(-1)"><ui-icon name="minus"/></button>
    <input [id]="'f-' + field()" [attr.inputmode]="field() === 'weight' || (kind() && field() !== 'level' && field() !== 'climb') ? 'decimal' : 'numeric'" [class.long]="shown().length > 5" [class.auto]="auto()" autocomplete="off" enterkeyhint="done" [value]="shown()" [placeholder]="mixed() ? 'varios' : '—'" (focus)="all($any($event.target))" (input)="typing = true" (blur)="typing && done($any($event.target), text())" (keydown.enter)="$any($event.target).blur()" (change)="read($any($event.target))">
    <button type="button" [attr.aria-label]="'Más ' + label().toLowerCase()" (click)="step.emit(1)"><ui-icon name="plus"/></button>`,
  styles: `:host{display:grid;grid-template-columns:minmax(0,1fr) 54px 84px 54px;align-items:center;gap:8px} label{font-weight:600;overflow-wrap:anywhere} small{display:block;font-size:.8125rem;color:var(--muted);font-weight:500}
    button{display:grid;place-items:center;min-height:var(--tall,54px);padding:0;border:0;border-radius:16px;background:var(--raised)} input{width:100%;min-height:var(--tall,54px);padding:0;border:0;border-radius:12px;background:none;text-align:center;font:800 1.875rem var(--display)} input::placeholder{font-size:1rem} .long{font-size:1.25rem} .auto{color:var(--muted);font-style:italic}`,
})
export class Stepper {
  readonly field = input.required<Field | LegField | 'rest' | 'count'>(); /** En el cardio, de qué tipo es: de él salen las unidades. */ readonly kind = input<Cardio | null>(null); /** Sale de una cuenta, no se ha escrito. */ readonly auto = input(false); readonly label = input.required<string>(); readonly note = input(''); readonly value = input<number | null | undefined>(null); readonly mixed = input(false); readonly empty = input(false);
  readonly step = output<number>(); readonly put = output<number | null>(); readonly text = computed(() => (this.mixed() ? '' : this.show(this.value() ?? null)));
  /** Mientras se escribe, no se toca: si el dato cambia por otro lado, se perdería lo que se lleva escrito. */
  typing = false; readonly shown = linkedSignal<string, string>({ source: this.text, computation: (t, before) => (this.typing && before ? before.value : t) });
  done(i: HTMLInputElement, text: string) { this.typing = false; i.value = text; this.shown.set(text); }
  private show(v: number | null) { const k = this.kind(); return k ? showLeg(v, this.field() as LegField, k) : showValue(v, this.field() as Field); }
  /** Al tocar la cifra se selecciona entera, para escribir encima. Un instante después: Safari, al levantar el dedo, quitaría la selección. */
  all(i: HTMLInputElement) { i.select(); setTimeout(() => { if (document.activeElement === i && i.value === this.text()) i.select(); }); }
  read(i: HTMLInputElement) { const k = this.kind(), v = k ? readLeg(i.value, this.field() as LegField, k) : readValue(i.value, this.field() as Field); if (v === undefined || (v === null && !this.empty())) this.done(i, this.text()); else { this.done(i, this.show(v)); this.put.emit(v); } }
}
