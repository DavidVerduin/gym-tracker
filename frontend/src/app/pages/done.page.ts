import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { setsText } from '@shared/src/load.js';
import { duration } from '@shared/src/when.js';
import { Goals } from '../core/goals';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { ExercisePhoto } from '../ui/exercise-photo';
import { Icon } from '../ui/icon';

const day = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }), hour = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
/** Resumen de una sesión terminada. Se puede volver a abrir, por si se terminó sin querer. */
@Component({
  selector: 'page-done', imports: [Back, ExercisePhoto, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/"/><h1>Resumen</h1></header><main class="page">@if (s(); as s) {
    @if (met().length) { <section class="panel met" aria-labelledby="met"><h2 id="met">{{ met().length === 1 ? '¡Meta conseguida!' : '¡Metas conseguidas!' }}</h2><ul>@for (v of met(); track v.goal.id) { <li><ui-icon name="check"/><span><b>{{ v.text }}</b></span></li> }</ul></section> }
    <section class="panel" aria-label="La sesión"><label class="field"><span>Nombre</span><input [value]="s.name" maxlength="60" autocomplete="off" (change)="rename($any($event.target))"></label><p class="muted">{{ when() }}</p>
      <dl><div><dt>Duración</dt><dd>{{ time() }}</dd></div><div><dt>Ejercicios</dt><dd>{{ made().length }}</dd></div><div><dt>Series</dt><dd>{{ series() }}</dd></div></dl></section>
    <section class="panel" aria-labelledby="made"><h2 id="made">Hecho</h2><ul>@for (c of made(); track c.item.id) { <li><exercise-photo [x]="c.x"/><span><b>{{ c.x.name }}</b><small>{{ sets(c) }}</small></span></li> }</ul></section>
    @if (left().length) { <section class="panel" aria-labelledby="left"><h2 id="left">Sin hacer</h2><p class="muted">No cuenta en tu progreso.</p><ul>@for (c of left(); track c.item.id) { <li><span><b>{{ c.x.name }}</b><small>{{ c.done ? 'Faltaron ' + (c.rows.length - c.done) + ' de ' + c.rows.length + ' series' : c.rows.length + ' series' }}</small></span></li> }</ul></section> }
    <div class="act"><button type="button" class="btn" (click)="reopen()">Volver a abrir</button><button type="button" class="btn primary" (click)="router.navigateByUrl('/')">Listo</button></div> }
    @else { <p class="muted">Esta sesión no está en este dispositivo.</p> }</main>`,
  styles: `.met{box-shadow:inset 0 0 0 3px var(--ok)} .met ui-icon{color:var(--ok);flex:none} dl{display:flex;flex-wrap:wrap;gap:12px 32px} dt{color:var(--muted);font-size:.875rem} dd{margin:0;font:700 1.5rem/1.2 var(--display)} ul{list-style:none;padding:0;display:grid;gap:12px} li{display:flex;align-items:center;gap:12px} li span{min-width:0;overflow-wrap:anywhere} small{display:block;color:var(--muted);font-size:.9375rem} exercise-photo{flex:none;width:56px;height:56px;border-radius:14px} .act{flex-wrap:wrap} .act .btn{flex:1 1 8rem}`,
})
export class DonePage {
  private readonly t = inject(Training); readonly router = inject(Router); readonly id = input.required<string>();
  readonly met = computed(() => this.goals.metIn(this.id())); private readonly goals = inject(Goals);
  readonly s = computed(() => this.t.sessions().find((x) => x.id === this.id() && x.end)); private readonly cards = computed(() => this.t.cardsOf(this.id()));
  readonly made = computed(() => this.cards().filter((c) => c.done)); readonly left = computed(() => this.cards().filter((c) => !c.full)); readonly series = computed(() => this.made().reduce((a, c) => a + c.done, 0));
  readonly time = computed(() => { const s = this.s()!; return duration(s.end! - s.start); }); readonly when = computed(() => { const s = this.s()!, d = day.format(s.start); return `${d[0].toUpperCase()}${d.slice(1)}, de ${hour.format(s.start)} a ${hour.format(s.end!)}`; });
  sets(c: { rows: Parameters<typeof setsText>[0]; x: { measure: Parameters<typeof setsText>[1] } }) { return setsText((c.rows as { id?: string | null }[]).filter((r) => r.id) as Parameters<typeof setsText>[0], c.x.measure); }
  rename(i: HTMLInputElement) { const name = i.value.trim(); if (name) void this.t.act(() => [{ do: 'edit', id: this.id(), changes: { name } }]); else i.value = this.s()!.name; }
  async reopen() { if (await this.t.reopen(this.id())) void this.router.navigateByUrl('/', { replaceUrl: true }); }
}
