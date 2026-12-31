import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, output, signal, viewChild } from '@angular/core';
import { isCardio } from '@shared/src/cardio.js';
import { GEAR, MEASURES, search, type Exercise } from '@shared/src/exercises.js';
import { MUSCLES } from '@shared/src/muscles.js';
import type { Offer } from '@shared/src/suggest.js';
import { Exercises } from '../core/exercises';
import { ExercisePill } from './exercise-pill';

interface Group { name: string; note?: string; list: Exercise[] }
const PAGE = 30;
/** Buscador de ejercicios. Enseña los primeros y, al llegar abajo, los siguientes. */
@Component({
  selector: 'exercise-list', imports: [ExercisePill], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="tools"><input type="search" aria-label="Buscar ejercicio" [placeholder]="only() ? 'Nombre o tipo' : 'Nombre, músculo o material'" [value]="query()" (input)="query.set($any($event.target).value)" autocomplete="off" enterkeyhint="search">
    @if (!only()) { <select aria-label="Músculo" (change)="muscle.set($any($event.target).value)"><option value="">Todos los músculos</option>@for (m of muscles; track m[0]) { <option [value]="m[0]" [selected]="m[0] === muscle()">{{ m[1] }}</option> }<option value="cardio" [selected]="muscle() === 'cardio'">Cardio</option></select> }</div>
    <p class="muted" role="status">{{ found().length === 1 ? '1 ejercicio' : found().length + ' ejercicios' }}</p>
    @for (g of shown(); track g.name) { @if (g.name) { <h3>{{ g.name }}@if (g.note) { <small>{{ g.note }}</small> }</h3> }<ul [attr.aria-label]="g.name || null">@for (x of g.list; track x.id) { <li><button type="button" (click)="pick.emit(x)"><exercise-pill [x]="x">{{ chosen().has(x.id) ? 'Añadido · ' : x.own ? 'Tuyo · ' : '' }}{{ about(x) }}</exercise-pill></button></li> }</ul> }<div #end class="end"></div>`,
  styles: `:host{display:grid;gap:10px} .tools{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;position:sticky;top:0;clip-path:inset(0 -6px);padding:6px 0;z-index:2}
    /* El mismo fondo de la pantalla, en su sitio y recortado a esta franja: tapa lo que pasa por debajo sin que se note. */
    .tools::before{content:'';position:fixed;z-index:-1;inset:0 0 auto;height:100lvh;background:var(--bg) var(--art,none) 0 0/cover} .tools>*{min-height:52px;padding:8px 14px;border:1px solid var(--line);border-radius:14px;background:var(--surface);min-width:0} @media(max-width:480px){.tools{grid-template-columns:minmax(0,1fr)}}
    h3{margin:10px 0 0;font:700 1.125rem/1.25 var(--display)} h3 small{display:block;font:500 .875rem/1.35 var(--body);color:var(--muted)} ul{list-style:none;padding:0;display:grid;gap:8px} li button{display:block;width:100%;padding:0;border:0;border-radius:20px;background:none} .end{height:1px}`,
})
export class ExerciseList {
  private readonly all = inject(Exercises).all; readonly chosen = input<ReadonlySet<string>>(new Set()); readonly pick = output<Exercise>(); readonly muscles = Object.entries(MUSCLES);
  readonly query = signal(''); readonly muscle = signal(''); /** Solo los de ese filtro, sin poder cambiarlo. */ readonly only = input(''); readonly found = computed(() => search(this.all(), this.query(), this.only() || this.muscle())); /** Lo que va por delante al añadir. Sin esto salen todos juntos. */ readonly offer = input<Offer | null>(null);
  /** Primero los usados; si no se ha buscado nada, las recomendaciones; y después, el resto. */
  private readonly groups = computed<Group[]>(() => {
    const o = this.offer(), all = this.found(); if (!o) return [{ name: '', list: all }];
    const fits = new Set(all), used = o.used.filter((x) => fits.has(x)), more = this.query().trim() || this.muscle() ? [] : o.more, out = new Set([...used, ...more]);
    return [{ name: 'Los que ya conoces', list: used }, { name: 'Recomendados', note: 'De lo que menos has trabajado esta semana', list: more }, { name: used.length || more.length ? 'Los demás' : '', list: all.filter((x) => !out.has(x)) }].filter((g) => g.list.length);
  });
  private readonly many = linkedSignal<string, number>({ source: () => this.query() + this.muscle(), computation: () => PAGE }); readonly shown = computed(() => { let left = this.many(); return this.groups().map((g) => { const list = g.list.slice(0, left); left -= list.length; return { ...g, list }; }).filter((g) => g.list.length); });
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
  about(x: Exercise) { return isCardio(x.measure) ? MEASURES[x.measure] : [...x.muscles.map((m) => MUSCLES[m]), GEAR[x.gear] ?? x.gear].filter(Boolean).join(' · '); }
}
