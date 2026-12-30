import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { isCardio } from '@shared/src/cardio.js';
import { GEAR, MEASURES, type Exercise, type Measure } from '@shared/src/exercises.js';
import { MUSCLES } from '@shared/src/muscles.js';
import { Data } from '../core/data';
import { Photos } from '../core/photos';
import { Icon } from './icon';

/** Crear o cambiar un ejercicio propio, con su foto. */
@Component({
  selector: 'exercise-form', imports: [FormsModule, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="form-title"><form (ngSubmit)="save()"><h2 id="form-title">{{ old() ? 'Cambiar ejercicio' : 'Nuevo ejercicio' }}</h2>
    <label class="field"><span>Nombre</span><input name="name" [(ngModel)]="name" maxlength="60" autocomplete="off" required></label>
    <label class="field"><span>Qué se apunta</span><select name="measure" [ngModel]="measure()" (ngModelChange)="measure.set($event)">@for (m of measures(); track m[0]) { <option [value]="m[0]">{{ m[1] }}</option> }</select></label>
    @if (!cardio()) { <label class="field"><span>Músculo principal</span><select name="muscle" [ngModel]="main()" (ngModelChange)="main.set($event)" required><option value="" disabled>Elige uno</option>@for (m of muscles; track m[0]) { <option [value]="m[0]">{{ m[1] }}</option> }</select></label>
    <fieldset><legend>También trabaja</legend>@for (m of muscles; track m[0]) { @if (m[0] !== main()) { <button type="button" class="chip" [attr.aria-pressed]="extra().includes(m[0])" (click)="toggle(m[0])">{{ m[1] }}</button> } }</fieldset>
    <label class="field"><span>Material</span><select name="gear" [(ngModel)]="gear">@for (g of gears; track g[0]) { <option [value]="g[0]">{{ g[1] }}</option> }</select></label> }
    <div class="photo">@if (url(); as u) { <img [src]="u" alt="Foto del ejercicio"> }<label class="btn"><ui-icon name="camera"/>Hacer foto<input type="file" accept="image/*" capture="environment" (change)="take($event)"></label><label class="btn"><ui-icon name="image"/>Elegir foto<input type="file" accept="image/*" (change)="take($event)"></label></div>
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    <div class="act"><button type="button" class="btn" (click)="close()">Cancelar</button><button class="btn primary" [disabled]="busy()">Guardar</button></div></form></dialog>`,
  styles: `form{display:grid;gap:16px} fieldset{border:0;padding:0;display:flex;flex-wrap:wrap;gap:8px} legend{font-weight:600;padding:0 0 6px} .photo{display:grid;grid-template-columns:1fr 1fr;gap:10px} img{grid-column:1/-1;width:100%;max-height:220px;object-fit:cover;border-radius:16px} .photo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer} .photo label{position:relative} .photo label:focus-within{outline:3px solid var(--text);outline-offset:2px}`,
})
export class ExerciseForm {
  private readonly data = inject(Data); private readonly photos = inject(Photos); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  readonly saved = output<string>(); readonly muscles = Object.entries(MUSCLES); readonly gears = Object.entries(GEAR); readonly measure = signal<Measure>('weight'); readonly cardio = computed(() => isCardio(this.measure()));
  /** Uno que ya existe no pasa de pesas a cardio, ni al revés: lo que se ha hecho con él dejaría de entenderse. */ readonly measures = computed(() => { const old = this.old(); return Object.entries(MEASURES).filter(([m]) => !old || isCardio(m) === isCardio(old.measure)); });
  readonly old = signal<Exercise | null>(null); readonly main = signal(''); readonly extra = signal<string[]>([]); readonly error = signal(''); readonly busy = signal(false);
  private readonly photo = signal<string | null>(null); readonly url = computed(() => { const p = this.photo(); return p ? this.photos.url(p)() : null; });
  name = ''; gear = 'maquina';

  open(x: Exercise | null = null, name = '') {
    this.old.set(x); this.name = x?.name ?? name; this.gear = x?.gear || 'maquina'; this.measure.set(x?.measure ?? 'weight'); this.main.set(x?.muscles[0] ?? ''); this.extra.set(x?.secondary ?? []); this.photo.set(x?.photo ?? null); this.error.set(''); this.box().nativeElement.showModal();
  }
  close() { this.box().nativeElement.close(); }
  toggle(m: string) { this.extra.update((l) => (l.includes(m) ? l.filter((x) => x !== m) : [...l, m])); }
  async take(e: Event) {
    const i = e.target as HTMLInputElement, f = i.files?.[0]; i.value = ''; if (!f) return;
    this.busy.set(true); this.error.set(''); try { this.photo.set(await this.photos.add(f)); } catch (x: any) { this.error.set(x.message); } finally { this.busy.set(false); }
  }
  async save() {
    const cardio = this.cardio(), main = cardio ? this.main() || 'quadriceps' : this.main();
    if (!this.name.trim() || !main) { this.error.set(this.name.trim() ? 'Elige el músculo principal' : 'Escribe un nombre'); return; }
    // El orden de la lista no significa nada: siempre el mismo, para que dos iguales no parezcan un cambio.
    const fields = { name: this.name.trim(), muscles: main, secondary: this.muscles.map(([m]) => m).filter((m) => m !== main && this.extra().includes(m)).join(), gear: cardio && !this.old() ? 'otro' : this.gear, measure: this.measure(), photo: this.photo() }, old = this.old();
    this.busy.set(true);
    try { const r = await this.data.run([old ? { do: 'edit', id: old.id, changes: fields } : { do: 'create', entity: 'exercise', fields }]); this.close(); this.saved.emit(old?.id ?? r!.created[0]); } catch (x: any) { this.error.set(x.message); } finally { this.busy.set(false); }
  }
}
