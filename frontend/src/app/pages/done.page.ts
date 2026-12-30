import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { setsText } from '@shared/src/load.js';
import { canReopen } from '@shared/src/past.js';
import { duration, spoken } from '@shared/src/when.js';
import { Goals } from '../core/goals';
import { History } from '../core/history';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { ExercisePhoto } from '../ui/exercise-photo';
import { Icon } from '../ui/icon';

/** Resumen de una sesión terminada. Se puede corregir o borrar y, si se acaba de terminar, volver a ponerla en marcha, por si fue sin querer. */
@Component({
  selector: 'page-done', imports: [Back, ExercisePhoto, Icon, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/"/><h1>Resumen</h1>@if (s()) { <button type="button" class="btn icon" aria-label="Borrar sesión" (click)="remove()"><ui-icon name="trash"/></button> }</header><main class="page">@if (s(); as s) {
    @if (met().length) { <section class="panel met" aria-labelledby="met"><h2 id="met">{{ met().length === 1 ? '¡Meta conseguida!' : '¡Metas conseguidas!' }}</h2><ul>@for (v of met(); track v.goal.id) { <li><ui-icon name="check"/><span><b>{{ v.text }}</b></span></li> }</ul></section> }
    <section class="panel" aria-label="La sesión"><label class="field"><span>Nombre</span><input [value]="s.name" maxlength="60" autocomplete="off" (change)="rename($any($event.target))"></label><p class="muted">{{ when() }}</p>
      <dl>@if (time(); as t) { <div><dt>Duración</dt><dd>{{ t }}</dd></div> }<div><dt>Ejercicios</dt><dd>{{ made().length }}</dd></div><div><dt>Series</dt><dd>{{ series() }}</dd></div></dl></section>
    <section class="panel" aria-labelledby="made"><h2 id="made">Hecho</h2><ul>@for (c of made(); track c.item.id) { <li><exercise-photo [x]="c.x"/><span><b>{{ c.x.name }}</b><small>{{ sets(c) }}</small></span></li> }</ul></section>
    @if (left().length) { <section class="panel" aria-labelledby="left"><h2 id="left">Sin hacer</h2><p class="muted">No cuenta en tu progreso.</p><ul>@for (c of left(); track c.item.id) { <li><span><b>{{ c.x.name }}</b><small>{{ c.done ? 'Faltaron ' + (c.rows.length - c.done) + ' de ' + c.rows.length + ' series' : c.rows.length + ' series' }}</small></span></li> }</ul></section> }
    <div class="act">@if (fresh()) { <button type="button" class="btn" (click)="reopen()">Volver a abrir</button> }<a class="btn" [routerLink]="['/sesion', s.id]">Corregir</a><button type="button" class="btn primary" (click)="router.navigateByUrl('/')">Listo</button></div> }
    @else { <p class="muted">Esta sesión no está en este dispositivo.</p> }</main>`,
  styles: `h1{flex:1} .met{box-shadow:inset 0 0 0 3px var(--ok)} .met ui-icon{color:var(--ok);flex:none} dl{display:flex;flex-wrap:wrap;gap:12px 32px} dt{color:var(--muted);font-size:.875rem} dd{margin:0;font:700 1.5rem/1.2 var(--display)} ul{list-style:none;padding:0;display:grid;gap:12px} li{display:flex;align-items:center;gap:12px} li span{min-width:0;overflow-wrap:anywhere} small{display:block;color:var(--muted);font-size:.9375rem} exercise-photo{flex:none;width:56px;height:56px;border-radius:14px} .act{flex-wrap:wrap} .act .btn{flex:1 1 8rem}`,
})
export class DonePage {
  private readonly t = inject(Training); readonly router = inject(Router); readonly id = input.required<string>();
  readonly met = computed(() => this.goals.metIn(this.id())); private readonly goals = inject(Goals);
  readonly s = computed(() => this.t.sessions().find((x) => x.id === this.id() && x.end)); private readonly cards = computed(() => this.t.cardsOf(this.id()));
  readonly made = computed(() => this.cards().filter((c) => c.done)); readonly left = computed(() => this.cards().filter((c) => !c.full)); readonly series = computed(() => this.made().reduce((a, c) => a + c.done, 0));
  /** Vacía si no se sabe: una sesión apuntada otro día puede no tenerla. */
  readonly time = computed(() => { const s = this.s()!; return s.end! > s.start ? duration(s.end! - s.start) : ''; }); readonly when = computed(() => spoken(this.s()!.start, this.s()!.end!));
  readonly fresh = computed(() => canReopen(this.s()!, Date.now()));
  sets(c: { rows: Parameters<typeof setsText>[0]; x: { measure: Parameters<typeof setsText>[1] } }) { return setsText((c.rows as { id?: string | null }[]).filter((r) => r.id) as Parameters<typeof setsText>[0], c.x.measure); }
  rename(i: HTMLInputElement) { const name = i.value.trim(); if (name) void this.t.act(() => [{ do: 'edit', id: this.id(), changes: { name } }]); else i.value = this.s()!.name; }
  private readonly h = inject(History).edit(this.id); private readonly location = inject(Location); private readonly before = !!this.router.currentNavigation()?.previousNavigation;
  async remove() { if (await this.h.remove()) { if (this.before) this.location.back(); else void this.router.navigateByUrl('/sesiones', { replaceUrl: true }); } }
  async reopen() { if (await this.t.reopen(this.id())) void this.router.navigateByUrl('/', { replaceUrl: true }); }
}
