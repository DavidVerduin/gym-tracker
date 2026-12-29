import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { MUSCLES } from '@shared/src/muscles.js';
import { Data } from '../core/data';
import { LIST, panels } from '../core/panels';
import { Plans } from '../core/plans';
import { Programs } from '../core/programs';
import { Week } from '../core/week';
import { Back } from '../ui/back';
import { ExercisePicker } from '../ui/exercise-picker';
import { ExerciseSheet } from '../ui/exercise-sheet';
import { Icon } from '../ui/icon';
import { MuscleWatch } from '../ui/muscle-watch';
import { OfflineBadge } from '../ui/offline-badge';
import { SessionCard } from '../ui/session-card';
import { WeekMuscles } from '../ui/week-muscles';

/** Preparar una sesión: su nombre y sus ejercicios, en orden y con sus series. Todo se guarda al momento. */
@Component({
  selector: 'page-prepare', imports: [Back, ExercisePicker, ExerciseSheet, Icon, OfflineBadge, MuscleWatch, SessionCard, WeekMuscles], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar" [inert]="p.adding()"><ui-back to="/preparar"/><h1 class="sr">Preparar sesión</h1>@if (here()) { <input class="title" aria-label="Nombre de la sesión" [value]="s.name()" maxlength="60" autocomplete="off" enterkeyhint="done" (keydown.enter)="$any($event.target).blur()" (change)="rename($any($event.target))">@if (saved()) { <button type="button" class="btn icon" aria-label="Borrar sesión" (click)="remove()"><ui-icon name="trash"/></button> } }</header>
    @if (here()) { <main [inert]="p.adding()"><div class="strip" [inert]="!!p.open()"><span class="state">@if (s.cards().length) { <offline-badge [id]="id()"/> }</span>@if (s.cards().length > 1) { <button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button> }</div>
      <ul aria-label="Ejercicios de la sesión" [inert]="!!p.open()">@for (c of s.cards(); track c.item.id; let i = $index, f = $first, l = $last) { <li><session-card [planning]="true" [c]="c" [moving]="moving()" [first]="f" [last]="l" (open)="p.show({ ficha: c.item.id })" (move)="p.shift(i, $event)"/></li> } @empty { <li class="first">Añade los ejercicios que vayas a hacer. Los que ya conoces entran con lo que hiciste la última vez.</li> }
        <li class="end"><div class="act"><button type="button" class="btn" [class.primary]="!s.cards().length" (click)="p.show({ anadir: 1 })"><ui-icon name="plus"/>Añadir ejercicio</button></div>@if (saved() && programs.all().length) { <label class="field"><span>Grupo</span><select (change)="s.assign($any($event.target).value || null)"><option value="">Ninguno</option>@for (g of programs.all(); track g.id) { <option [value]="g.id" [selected]="g.id === group()">{{ g.name }}</option> }</select></label> }@if (s.cards().length) { <week-muscles class="panel" [week]="week()"/> }</li></ul>
      @if (p.open(); as c) { <exercise-sheet [c]="c" [from]="s" [planning]="true" (closed)="p.hide()"/> }</main>
      @if (s.cards().length && !p.adding() && !p.open()) { <footer class="act"><button type="button" class="btn" (click)="start()"><ui-icon name="play"/>Empezar ahora</button><button type="button" class="btn primary" (click)="accept()">Listo</button></footer> }
      @if (p.adding()) { <exercise-picker [cards]="s.cards()" (pick)="s.add($event)" (closed)="p.hide()"/> }
      <dialog #gap aria-labelledby="gap"><h2 id="gap">Esta semana {{ gone().length === 1 ? 'te falta' : 'te faltan' }}</h2><p class="gone">{{ gone().join(', ') }}</p><p class="muted">Cuenta lo hecho desde el lunes, esta sesión y las que te quedan del grupo.</p>
        <div class="act"><button type="button" class="btn" (click)="gap.close(); p.show({ anadir: 1 })"><ui-icon name="plus"/>Añadir ejercicio</button><button type="button" class="btn primary" (click)="gap.close(); done()">Seguir así</button></div><button type="button" class="btn" (click)="gap.close(); watch.open()">Elegir qué músculos vigila</button></dialog><muscle-watch #watch/> }
    @else if (data.ready()) { <main class="page"><p class="muted">Esta sesión no está en este dispositivo.</p></main> }`,
  styles: [LIST, `.field,week-muscles{margin-top:18px} dialog[open]{display:grid;gap:14px} .gone{font:700 1.25rem/1.3 var(--display);overflow-wrap:anywhere} dialog .act{flex-wrap:wrap} dialog .act .btn{flex:1 1 9rem} .state{flex:1;min-width:0} .strip:not(:has(button,offline-badge)){display:none} footer{width:100%;max-width:720px;margin:0 auto;padding:10px 16px calc(12px + var(--bottom));flex-wrap:wrap} footer .btn{flex:1 1 9rem}`],
})
export class PreparePage {
  readonly data = inject(Data); private readonly plans = inject(Plans); private readonly router = inject(Router); readonly id = input.required<string>(); /** Recién pedida: aún no existe. */ readonly nueva = input<string>();
  /** En qué grupo se crea. */ readonly grupo = input<string>(); readonly programs = inject(Programs);
  readonly s = this.plans.edit(this.id, this.grupo); readonly group = computed(() => this.plans.get(this.id())?.program ?? ''); readonly p = panels(this.s); readonly moving = signal(false); readonly saved = computed(() => !!this.plans.get(this.id())); readonly here = computed(() => this.data.ready() && (this.saved() || !!this.nueva()));
  rename(i: HTMLInputElement) { const name = i.value.trim(); if (name) void this.s.rename(name); else i.value = this.s.name(); }
  private readonly w = inject(Week); readonly week = computed(() => this.w.of(this.id())); readonly gone = computed(() => this.w.missing(this.week()).map((m) => MUSCLES[m])); private readonly gap = viewChild<ElementRef<HTMLDialogElement>>('gap');
  /** Da la sesión por buena. Si algún músculo se queda sin trabajar esta semana, antes lo dice. */
  accept() { if (this.gone().length) this.gap()!.nativeElement.showModal(); else this.done(); }
  /** Vuelve a donde se estaba: la lista o el grupo. */
  private readonly location = inject(Location); private readonly before = !!this.router.currentNavigation()?.previousNavigation;
  done() { if (this.before) this.location.back(); else void this.router.navigateByUrl('/preparar'); }
  async start() { if (await this.plans.start(this.plans.get(this.id())!)) void this.router.navigateByUrl('/'); }
  async remove() { await this.s.remove(); this.done(); }
}
