import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Data } from '../core/data';
import { Look } from '../core/look';
import { Music } from '../core/music';
import { LIST, panels } from '../core/panels';
import { Training } from '../core/training';
import { Clock } from '../ui/clock';
import { ExercisePicker } from '../ui/exercise-picker';
import { ExerciseSheet } from '../ui/exercise-sheet';
import { Forgotten } from '../ui/forgotten';
import { Icon } from '../ui/icon';
import { MusicBar } from '../ui/music';
import { Nav } from '../ui/nav';
import { SessionCard } from '../ui/session-card';
import { Start } from '../ui/start';
import { SyncBadge } from '../ui/sync-badge';

/** El panel de la sesión: arriba el cronómetro, abajo la música y en medio los ejercicios, que son lo único que se desplaza. */
@Component({
  selector: 'page-session', imports: [Clock, ExercisePicker, ExerciseSheet, Forgotten, Icon, MusicBar, Nav, SessionCard, Start, SyncBadge], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock [small]="!!p.open()" [inert]="p.adding()"><sync-badge/></ui-clock>
    @if (t.active(); as a) { <main [inert]="p.adding()"><h1 class="sr">{{ a.name }}</h1>
      <div class="strip" [inert]="!!p.open()"><span>{{ t.full() }} de {{ t.cards().length }}</span><div aria-hidden="true">@for (c of t.cards(); track c.item.id) { <b><i [class.full]="c.full" [style.width.%]="(100 * c.done) / c.rows.length"></i></b> }</div><button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button></div>
      <ul aria-label="Ejercicios de la sesión" [class.busy]="busy()" [inert]="!!p.open()">@for (c of t.cards(); track c.item.id; let i = $index, f = $first, l = $last) { <li><session-card [c]="c" [moving]="moving()" [first]="f" [last]="l" (one)="t.one(c.item.id)" (open)="p.show({ ficha: c.item.id })" (move)="p.shift(i, $event)"/></li> } @empty { <li class="first">Añade el primer ejercicio. Entrará con lo que hiciste la última vez.</li> }<li class="end"><div class="act"><button type="button" class="btn" [class.primary]="!t.cards().length" (click)="p.show({ anadir: 1 })"><ui-icon name="plus"/>Añadir ejercicio</button><button type="button" class="btn" (click)="finish()"><ui-icon name="check"/>Terminar sesión</button></div><ui-nav class="inline"/></li></ul>@if (p.open(); as c) { <exercise-sheet [c]="c" (closed)="p.hide()"/> }</main><ui-music [inert]="p.adding()"/>@if (p.adding()) { <exercise-picker [cards]="t.cards()" (pick)="t.add($event)" (closed)="p.hide()"/> }<ui-forgotten (finish)="finish()"/> }
    @else { <main class="page">@if (ready()) { <ui-start/> }</main><ui-nav/> }`,
  styles: [LIST, `.page{overflow-y:auto;padding-top:20px} .strip div{flex:1;display:flex;gap:4px} .strip b{flex:1;height:7px;border-radius:9px;background:var(--raised);overflow:hidden} .strip i{display:block;height:100%;background:var(--accent)} .strip i.full{background:var(--ok)} .busy{pointer-events:none} .end{margin:4px -16px -16px} .end .act{padding:0 16px 14px}`],
})
export class SessionPage {
  readonly t = inject(Training); readonly ready = inject(Data).ready; readonly moving = signal(false);
  private readonly router = inject(Router); private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement; readonly p = panels(this.t);
  /** Mientras la lista se recoloca no se puede tocar: el segundo de dos toques seguidos caería en otro ejercicio. */
  readonly busy = signal(false);
  constructor() {
    const { black } = inject(Look), music = inject(Music); effect(() => black.set(!!this.t.active() && !!music.song() && !this.p.adding())); inject(DestroyRef).onDestroy(() => black.set(false));
    effect((clean) => {
      const s = this.t.shown(); if (!s) return; this.busy.set(true);
      const now = setTimeout(() => this.scroll(s.id)), end = setTimeout(() => { this.busy.set(false); this.t.shown.set(null); }, 500); clean(() => { clearTimeout(now); clearTimeout(end); });
    });
  }
  /** Lleva la lista hasta un ejercicio, para que sea el primero que se ve. Sin él, hasta el final: solo queda terminar. */
  private scroll(id?: string) {
    const list = this.host.querySelector('main > ul'), i = this.t.cards().findIndex((c) => c.item.id === id), to = list?.children[id ? i : list.children.length - 1]; if (!list || !to) return;
    list.scrollTo({ top: list.scrollTop + to.getBoundingClientRect().top - list.getBoundingClientRect().top - 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    // Al recolocarse, el navegador suelta el foco del botón.
    if (document.activeElement === document.body) to.querySelector<HTMLElement>('button.go')?.focus({ preventScroll: true });
  }
  async finish() { const id = await this.t.finish(); if (id) void this.router.navigate(['/hecha', id]); }
}
