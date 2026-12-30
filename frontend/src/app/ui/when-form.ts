import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, linkedSignal, output } from '@angular/core';
import { dayOf, formOf, whenOf, type Form, type When } from '@shared/src/past.js';

/** Cuándo fue una sesión: día, hora y, si se sabe, cuánto duró. Mientras algo no valga lo dice y no avisa del cambio. */
@Component({
  selector: 'when-form', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<label class="field"><span>Día</span><input type="date" [max]="today" [value]="form().day" (change)="put({ day: $any($event.target).value })"></label>
    <label class="field"><span>Hora</span><input type="time" [value]="form().hour" (change)="put({ hour: $any($event.target).value })"></label>
    <label class="field"><span>Duración</span><input inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="En minutos" aria-describedby="when-note" [value]="form().length" (keydown.enter)="$any($event.target).blur()" (change)="put({ length: $any($event.target).value })"></label>
    <p id="when-note" class="muted">Si no sabes cuánto duró, déjalo vacío.</p>@if (error(); as e) { <p class="error" role="alert">{{ e }}</p> }`,
  styles: `:host{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7rem),1fr));gap:12px} .field{min-width:0} .field:first-child,p{grid-column:1/-1} p{font-size:.9375rem} input{min-width:0;appearance:none;-webkit-appearance:none}`,
})
export class WhenForm {
  readonly when = input.required<When>(); readonly moved = output<When>(); readonly today = dayOf(Date.now()); private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly form = linkedSignal<Form>(() => formOf(this.when())); private readonly result = computed(() => whenOf(this.form(), this.when(), Date.now())); readonly error = computed(() => { const r = this.result(); return typeof r === 'string' ? r : ''; });
  put(x: Partial<Form>) { this.form.update((f) => ({ ...f, ...x })); const r = this.result(); if (typeof r !== 'string') this.moved.emit(r); }
  /** Si lo escrito vale. Si no, lleva hasta ello. */
  check() { if (!this.error()) return true; const fold = this.host.closest('details'); if (fold) fold.open = true; this.host.querySelector('input')?.focus(); this.host.scrollIntoView({ block: 'center' }); return false; }
}
