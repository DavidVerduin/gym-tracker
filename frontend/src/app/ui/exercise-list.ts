import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, linkedSignal, output, signal, viewChild } from '@angular/core';
import { GEAR, search, type Exercise } from '@shared/src/exercises.js';
import { MUSCLES } from '@shared/src/muscles.js';
import { Exercises } from '../core/exercises';
import { ExercisePhoto } from './exercise-photo';

const PAGE = 30;
/** Buscador de ejercicios. Enseña los primeros y, al llegar abajo, los siguientes. */
@Component({
  selector: 'exercise-list', imports: [ExercisePhoto], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="tools"><input type="search" aria-label="Buscar ejercicio" placeholder="Nombre, músculo o material" [value]="query()" (input)="query.set($any($event.target).value)" autocomplete="off" enterkeyhint="search">
    <select aria-label="Músculo" (change)="muscle.set($any($event.target).value)"><option value="">Todos los músculos</option>@for (m of muscles; track m[0]) { <option [value]="m[0]" [selected]="m[0] === muscle()">{{ m[1] }}</option> }</select></div>
    <p class="muted" role="status">{{ found().length === 1 ? '1 ejercicio' : found().length + ' ejercicios' }}</p>
    <ul>@for (x of shown(); track x.id) { <li><button type="button" (click)="pick.emit(x)"><exercise-photo [x]="x"/><span><b>{{ x.name }}</b><small>{{ x.own ? 'Tuyo · ' : '' }}{{ about(x) }}</small></span></button></li> }</ul><div #end class="end"></div>`,
  styles: `:host{display:grid;gap:10px} .tools{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;position:sticky;top:0;background:var(--bg);padding:6px 0;z-index:2} .tools>*{min-height:52px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);min-width:0} @media(max-width:480px){.tools{grid-template-columns:minmax(0,1fr)}}
    ul{list-style:none;padding:0;display:grid;gap:8px} li button{display:grid;grid-template-columns:88px minmax(0,1fr);align-items:center;gap:14px;width:100%;min-height:72px;padding:0 14px 0 0;border:0;border-radius:16px;background:var(--surface);text-align:left;overflow:hidden} exercise-photo{height:72px} span{padding:8px 0} b,small{display:block;line-height:1.25} small{color:var(--muted);margin-top:3px} .end{height:1px}`,
})
export class ExerciseList {
  private readonly all = inject(Exercises).all; readonly pick = output<Exercise>(); readonly muscles = Object.entries(MUSCLES);
  readonly query = signal(''); readonly muscle = signal(''); readonly found = computed(() => search(this.all(), this.query(), this.muscle()));
  private readonly many = linkedSignal<string, number>({ source: () => this.query() + this.muscle(), computation: () => PAGE }); readonly shown = computed(() => this.found().slice(0, this.many()));
  private readonly end = viewChild.required<ElementRef<HTMLElement>>('end');
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const end = this.end().nativeElement, o = new IntersectionObserver((l) => {
        if (!l.at(-1)!.isIntersecting || this.many() >= this.found().length) return;
        // Se vuelve a vigilar tras cada tanda: si al pintarla el final sigue a la vista, el navegador no avisaría otra vez.
        this.many.update((n) => n + PAGE); requestAnimationFrame(() => { o.unobserve(end); o.observe(end); });
      }, { rootMargin: '600px' });
      o.observe(end); destroy.onDestroy(() => o.disconnect());
    });
  }
  about(x: Exercise) { return [...x.muscles.map((m) => MUSCLES[m]), GEAR[x.gear] ?? x.gear].filter(Boolean).join(' · '); }
}
