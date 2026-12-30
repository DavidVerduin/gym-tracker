import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { spoken } from '@shared/src/when.js';
import { Data } from '../core/data';
import { History } from '../core/history';
import { LIST, panels } from '../core/panels';
import { Back } from '../ui/back';
import { ExercisePicker } from '../ui/exercise-picker';
import { ExerciseSheet } from '../ui/exercise-sheet';
import { Icon } from '../ui/icon';
import { SessionCard } from '../ui/session-card';
import { WhenForm } from '../ui/when-form';

/** Apuntar o corregir una sesión que ya pasó. La misma lista y la misma ficha que en la que está en marcha, con cuándo fue donde va el cronómetro, y sin música. */
@Component({
  selector: 'page-past', imports: [Back, ExercisePicker, ExerciseSheet, Icon, SessionCard, WhenForm], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar" [inert]="p.adding()"><ui-back [to]="'/hecha/' + id()"/><h1 class="sr">Apuntar sesión</h1>@if (h.s(); as s) { <input class="title" aria-label="Nombre de la sesión" [value]="s.name" maxlength="60" autocomplete="off" enterkeyhint="done" (keydown.enter)="$any($event.target).blur()" (change)="rename($any($event.target))"> }</header>
    @if (when(); as w) { <main [inert]="p.adding()">
      <div class="scroll" [inert]="!!p.open()"><details class="panel"><summary><span>{{ spoken() }}</span><span class="go">Cambiar</span></summary><when-form [when]="w" (moved)="h.when($event)"/></details>
        <div class="strip"><span>{{ full() }} de {{ h.cards().length }}</span>@if (h.cards().length > 1) { <button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button> }</div>
        <ul aria-label="Ejercicios de la sesión">@for (c of h.cards(); track c.item.id; let i = $index, f = $first, l = $last) { <li><session-card [c]="c" [moving]="moving()" [first]="f" [last]="l" (one)="h.one(c.item.id)" (open)="p.show({ ficha: c.item.id })" (move)="p.shift(i, $event)"/></li> } @empty { <li class="first">Añade los ejercicios que hiciste. Entran con lo de la vez anterior a ese día.</li> }
          <li class="end"><div class="act"><button type="button" class="btn" [class.primary]="!h.cards().length" (click)="p.show({ anadir: 1 })"><ui-icon name="plus"/>Añadir ejercicio</button></div></li></ul></div>
      @if (p.open(); as c) { <exercise-sheet [c]="c" [from]="h" (closed)="p.hide()"/> }</main>
      @if (h.cards().length && !p.adding() && !p.open()) { <footer class="act"><button type="button" class="btn" [class.primary]="h.waiting()" [disabled]="!h.waiting()" (click)="h.whole()"><ui-icon name="check"/>Todo hecho</button><button type="button" class="btn" [class.primary]="!h.waiting()" (click)="done()">Listo</button></footer> }
      @if (p.adding()) { <exercise-picker [cards]="h.cards()" (pick)="h.add($event)" (closed)="p.hide()"/> } }
    @else if (data.ready()) { <main class="page"><p class="muted">Esta sesión no está en este dispositivo.</p></main> }`,
  styles: [LIST, `.scroll{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-top:4px} .panel{display:block;margin:0 16px 2px;padding:0 18px} .panel[open]{padding-bottom:18px} summary{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;min-height:52px;padding:6px 0;cursor:pointer;list-style:none;overflow-wrap:anywhere} summary::-webkit-details-marker{display:none} .go{color:var(--accent);font-weight:600} [open] .go{visibility:hidden} .strip{justify-content:space-between;min-height:44px} ul{flex:none;overflow:visible} footer{width:100%;max-width:720px;margin:0 auto;padding:10px 16px calc(12px + var(--bottom));flex-wrap:wrap} footer .btn{flex:1 1 9rem}`],
})
export class PastPage {
  readonly data = inject(Data); private readonly router = inject(Router); private readonly location = inject(Location); readonly id = input.required<string>(); readonly h = inject(History).edit(this.id); readonly p = panels(this.h); readonly moving = signal(false); private readonly form = viewChild(WhenForm);
  readonly when = computed(() => { const s = this.h.s(); return s ? { start: s.start, end: s.end! } : null; }, { equal: (a, b) => a?.start === b?.start && a?.end === b?.end }); readonly spoken = computed(() => spoken(this.when()!.start, this.when()!.end)); readonly full = computed(() => this.h.cards().filter((c) => c.full).length);
  /** Desde el resumen se vuelve a él; si no, se pone en su lugar. */
  private readonly from = this.router.currentNavigation()?.previousNavigation?.finalUrl?.toString() ?? '';
  constructor() { inject(DestroyRef).onDestroy(() => { if (this.h.s() && !this.h.done()) void this.h.remove('No había nada apuntado: no se ha guardado'); }); }
  rename(i: HTMLInputElement) { const name = i.value.trim(); if (name) void this.h.rename(name); else i.value = this.h.s()!.name; }
  done() {
    if (!this.form()!.check()) return; const to = `/hecha/${this.id()}`;
    if (!this.h.done()) void this.router.navigateByUrl('/', { replaceUrl: true }); else if (this.from === to) this.location.back(); else void this.router.navigateByUrl(to, { replaceUrl: true });
  }
}
