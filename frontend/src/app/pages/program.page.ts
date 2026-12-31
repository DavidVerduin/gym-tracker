import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MAX_WEEK } from '@shared/src/program.js';
import type { Session } from '@shared/src/training.js';
import { ago } from '@shared/src/when.js';
import { Data } from '../core/data';
import { Plans } from '../core/plans';
import { Programs } from '../core/programs';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { Icon } from '../ui/icon';
import { PlanRow } from '../ui/plan-row';
import { Stepper } from '../ui/stepper';

/** Un grupo de sesiones: cuáles son, en qué orden van y cuántas se hacen a la semana. */
@Component({
  selector: 'page-program', imports: [Back, Icon, PlanRow, RouterLink, Stepper], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/preparar"/><h1 class="sr">Grupo de sesiones</h1>@if (here()) { <input class="title" aria-label="Nombre del grupo" [value]="g.name()" maxlength="60" autocomplete="off" enterkeyhint="done" (keydown.enter)="$any($event.target).blur()" (change)="rename($any($event.target))">@if (g.saved()) { <button type="button" class="btn icon" aria-label="Borrar grupo" (click)="remove()"><ui-icon name="trash"/></button> } }</header>
    <main class="page">@if (here()) {
      <section class="panel" aria-label="Cada semana"><ui-stepper field="count" label="Sesiones" note="por semana" [least]="1" [most]="maxWeek" [value]="g.perWeek()" (step)="g.step($event)" (put)="g.often($event ?? 1)"/></section>
      @if (programs.all().length > 1 && g.saved()) { <label class="panel row switch"><ui-icon name="check"/><span><b>Seguir este grupo</b><small>Al empezar te propone la que toca de este</small></span><input type="checkbox" role="switch" [checked]="active()" [disabled]="active()" (change)="programs.follow(id())"></label> }
      <section aria-labelledby="list"><div class="head"><h2 id="list">Sesiones</h2>@if (g.list().length > 1) { <button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button> }</div>
        @if (g.list().length) { <ol>@for (x of g.list(); track x.id; let i = $index, f = $first, l = $last) { <li>@if (moving()) { <div class="panel row"><b>{{ x.name }}</b><span class="move"><button type="button" class="btn icon" [attr.aria-label]="'Subir ' + x.name" [disabled]="f" (click)="g.move(i, -1)"><ui-icon name="up"/></button><button type="button" class="btn icon" [attr.aria-label]="'Bajar ' + x.name" [disabled]="l" (click)="g.move(i, 1)"><ui-icon name="down"/></button></span></div> }
          @else { <a class="panel" [routerLink]="['/preparar', x.id]"><plan-row [id]="x.id" [name]="x.name" [about]="plans.about(x.id)" [next]="active() && next()?.id === x.id"><ui-icon name="go"/></plan-row></a> }</li> }</ol> }
        @else { <p class="muted">Ponlas en el orden en que las haces. Al empezar te propondrá la siguiente, aunque te saltes días.</p> }
        <button type="button" class="btn" [class.primary]="!g.list().length" (click)="added.set([]); box.showModal()"><ui-icon name="plus"/>Añadir sesión</button></section>
      @if (g.list().length) { <button type="button" class="btn" (click)="twin()"><ui-icon name="copy"/>Duplicar grupo</button><a class="btn" routerLink="/analisis" [queryParams]="{ grupo: id() }"><ui-icon name="chart"/>Analizar el grupo</a> } }
    @else if (data.ready()) { <p class="muted">Este grupo no está en este dispositivo.</p> }</main>
    <dialog #box aria-labelledby="add"><h2 id="add">Añadir sesión</h2>
      <button type="button" class="pick row" (click)="fresh()"><ui-icon name="plus"/><span><b>Nueva</b><small>Eliges tú los ejercicios</small></span><ui-icon name="go"/></button>
      @if (programs.loose().length) { <h3>Preparadas</h3>@for (x of programs.loose(); track x.id) { <button type="button" class="pick row" (click)="g.bring(x)"><ui-icon name="list"/><span><b>{{ x.name }}</b><small>{{ plans.about(x.id) }}</small></span><ui-icon name="plus"/></button> } }
      @if (programs.history().length) { <h3>Ya hechas</h3>@for (s of programs.history(); track s.id) { <button type="button" class="pick row" [disabled]="added().includes(s.id)" (click)="copy(s)"><ui-icon name="history"/><span><b>{{ s.name }}</b><small>{{ added().includes(s.id) ? 'Añadida' : when(s) }}</small></span><ui-icon [name]="added().includes(s.id) ? 'check' : 'plus'"/></button> } }
      <div class="act"><button type="button" class="btn primary" (click)="box.close()">Listo</button></div></dialog>`,
  styles: `section:not(.panel){display:grid;gap:10px} .head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px} .head button{min-height:44px;padding:0 4px;border:0;background:none;color:var(--accent);font-weight:600} ol{list-style:none;padding:0;display:grid;gap:10px} a.panel{display:block;color:inherit;text-decoration:none;padding:14px 18px} div.panel{grid-template-columns:minmax(0,1fr) auto;padding:10px 10px 10px 18px} .move{display:flex;gap:6px} .btn{min-height:52px} .move .btn{min-height:48px}
    dialog h3{margin:18px 0 8px;font:700 1rem/1.25 var(--display);color:var(--muted)} .pick{display:grid;gap:14px;width:100%;min-height:60px;padding:8px 0;border:0;border-bottom:1px solid var(--line);background:none;text-align:left} .act{position:sticky;bottom:calc(-18px - var(--bottom));margin:0 -18px calc(-18px - var(--bottom));padding:14px 18px calc(18px + var(--bottom));background:var(--surface)}`,
})
export class ProgramPage {
  readonly data = inject(Data); readonly programs = inject(Programs); readonly plans = inject(Plans); private readonly t = inject(Training); private readonly router = inject(Router); readonly id = input.required<string>(); /** Recién pedido: aún no existe. */ readonly nuevo = input<string>();
  readonly maxWeek = MAX_WEEK; readonly g = this.programs.edit(this.id); readonly moving = signal(false); readonly added = signal<string[]>([]); readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  readonly here = computed(() => this.data.ready() && (!!this.g.saved() || !!this.nuevo())); readonly active = computed(() => this.programs.active()?.id === this.id()); readonly next = computed(() => this.programs.next(this.id()));
  when(s: Session) { return `${ago(s.start, Date.now())} · ${this.t.about(s.id)}`; }
  rename(i: HTMLInputElement) { const name = i.value.trim(); if (name) void this.g.rename(name); else i.value = this.g.name(); }
  async copy(s: Session) { if (await this.g.copy(s)) this.added.update((l) => [...l, s.id]); }
  async fresh() { if (!this.g.saved()) await this.g.create(); this.box().nativeElement.close(); void this.router.navigate(['/preparar', this.plans.draft()], { queryParams: { nueva: 1, grupo: this.id() } }); }
  async twin() { const id = await this.g.twin(); if (id) void this.router.navigate(['/grupo', id]); }
  async remove() { await this.g.remove(); void this.router.navigateByUrl('/preparar'); }
}
