import { ChangeDetectionStrategy, Component, computed, effect, type ElementRef, input, output, viewChild } from '@angular/core';
import { readLeg, showLeg, type Cardio, type LegField } from '@shared/src/cardio.js';
import { readValue, showValue, type Field } from '@shared/src/load.js';
import { Icon } from './icon';

/** Un número con «−» y «+», que también se puede escribir. Si lo escrito no se entiende, vuelve a lo que había. */
@Component({
  selector: 'ui-stepper', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label [attr.for]="'f-' + field()">{{ label() }}<small>{{ note() }}</small></label>
    <button type="button" [attr.aria-label]="'Menos ' + label().toLowerCase()" (click)="step.emit(-1)"><ui-icon name="minus"/></button>
    <input #box [id]="'f-' + field()" [attr.inputmode]="field() === 'weight' || (kind() && field() !== 'level' && field() !== 'climb') ? 'decimal' : 'numeric'" [class.long]="text().length > 5" [class.auto]="auto()" autocomplete="off" enterkeyhint="done" [placeholder]="mixed() ? 'varios' : '—'" (focus)="all($any($event.target))" (input)="typing = true" (blur)="typing && done($any($event.target), text())" (keydown.enter)="$any($event.target).blur()" (change)="read($any($event.target))">
    <button type="button" [attr.aria-label]="'Más ' + label().toLowerCase()" (click)="step.emit(1)"><ui-icon name="plus"/></button>`,
  styles: `:host{display:grid;grid-template-columns:minmax(0,1fr) 54px 84px 54px;align-items:center;gap:8px} label{font-weight:600;overflow-wrap:anywhere} small{display:block;font-size:.8125rem;color:var(--muted);font-weight:500}
    button{display:grid;place-items:center;min-height:var(--tall,54px);padding:0;border:0;border-radius:16px;background:var(--raised)} input{width:100%;min-height:var(--tall,54px);padding:0;border:0;border-radius:12px;background:none;text-align:center;font:800 1.875rem var(--display)} input::placeholder{font-size:1rem} .long{font-size:1.25rem} .auto{color:var(--muted);font-style:italic}`,
})
export class Stepper {
  readonly field = input.required<Field | LegField | 'rest' | 'count' | 'mins'>(); /** En el cardio, de qué tipo es: de él salen las unidades. */ readonly kind = input<Cardio | null>(null); /** Sale de una cuenta, no se ha escrito. */ readonly auto = input(false); readonly label = input.required<string>(); readonly note = input(''); readonly value = input<number | null | undefined>(null); readonly mixed = input(false); readonly empty = input(false);
  readonly step = output<number>(); readonly put = output<number | null>(); readonly text = computed(() => (this.mixed() ? '' : this.show(this.value() ?? null)));
  /** Lo que admite: lo que se pase se queda en el límite. */ readonly least = input(0); readonly most = input(Infinity); private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  /** Mientras se escribe, no se toca: si el dato cambia por otro lado, se perdería lo que se lleva escrito. Por eso la cifra no va en la plantilla: al repintar por el dato anterior, borraría el que se acaba de empezar. */
  typing = false;
  constructor() { effect(() => { const t = this.text(), i = this.box().nativeElement; if (this.typing || i.value === t) return; i.value = t; if (document.activeElement === i) i.select(); }); }
  done(i: HTMLInputElement, text: string) { this.typing = false; i.value = text; }
  private show(v: number | null) { const k = this.kind(); return k ? showLeg(v, this.field() as LegField, k) : showValue(v, this.field() as Field); }
  /** Al tocar la cifra se selecciona entera, para escribir encima. Un instante después: Safari, al levantar el dedo, quitaría la selección. */
  all(i: HTMLInputElement) { i.select(); setTimeout(() => { if (document.activeElement === i && !this.typing) i.select(); }); }
  read(i: HTMLInputElement) {
    const k = this.kind(), n = k ? readLeg(i.value, this.field() as LegField, k) : readValue(i.value, this.field() as Field); if (n === undefined || (n === null && !this.empty())) return this.done(i, this.text());
    const v = n === null ? n : Math.min(this.most(), Math.max(this.least(), n)); this.done(i, this.show(v)); this.put.emit(v);
  }
}
