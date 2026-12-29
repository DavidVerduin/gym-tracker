import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Data } from '../core/data';
import { Look } from '../core/look';
import { Music } from '../core/music';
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
  template: `<ui-clock [small]="!!open()" [inert]="adding()"><span>{{ t.active() ? 'Sesión: ' + t.time() : '' }}</span><sync-badge/></ui-clock>
    @if (t.active(); as a) { <main [inert]="adding()"><h1 class="sr">{{ a.name }}</h1>
      <div class="strip" [inert]="!!open()"><span>{{ t.full() }} de {{ t.cards().length }}</span><div aria-hidden="true">@for (c of t.cards(); track c.item.id) { <b><i [class.full]="c.full" [style.width.%]="(100 * c.done) / c.rows.length"></i></b> }</div><button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button></div>
      <ul aria-label="Ejercicios de la sesión" [inert]="!!open()">@for (c of t.cards(); track c.item.id; let i = $index, f = $first, l = $last) { <li><session-card [c]="c" [moving]="moving()" [first]="f" [last]="l" (one)="t.one(c.item.id)" (open)="go({ ficha: c.item.id })" (move)="shift(i, $event)"/></li> } @empty { <li class="first">Añade el primer ejercicio. Entrará con lo que hiciste la última vez.</li> }<li class="end"><div class="act"><button type="button" class="btn" [class.primary]="!t.cards().length" (click)="go({ anadir: 1 })"><ui-icon name="plus"/>Añadir ejercicio</button><button type="button" class="btn" (click)="finish()"><ui-icon name="check"/>Terminar sesión</button></div><ui-nav class="inline"/></li></ul>@if (open(); as c) { <exercise-sheet [c]="c" (closed)="hide()"/> }</main><ui-music [inert]="adding()"/>@if (adding()) { <exercise-picker [chosen]="chosen()" (pick)="t.add($event)" (closed)="hide()"/> }<ui-forgotten (finish)="finish()"/> }
    @else { <main class="page">@if (ready()) { <ui-start/> }</main><ui-music/><ui-nav/> }`,
  styles: `:host{display:flex;flex-direction:column;height:100dvh} main{flex:1;min-height:0;width:100%;max-width:720px;margin:0 auto} main:not(.page){position:relative;display:flex;flex-direction:column} .page{overflow-y:auto;padding-top:20px}
    .strip{display:flex;align-items:center;gap:12px;padding:4px 16px;color:var(--muted);font-size:.875rem;font-weight:500} .strip div{flex:1;display:flex;gap:4px} .strip b{flex:1;height:7px;border-radius:9px;background:var(--raised);overflow:hidden} .strip i{display:block;height:100%;background:var(--accent)} .strip i.full{background:var(--ok)}
    .strip button{min-height:44px;padding:0 4px;border:0;background:none;color:var(--accent);font-weight:600;font-size:.9375rem}
    ul{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;list-style:none;padding:2px 16px 16px;display:grid;gap:10px;align-content:start} .end{margin:4px -16px -16px} .end .act{flex-wrap:wrap;padding:0 16px 14px} .end .btn{flex:1 1 9rem} .first{padding:18px 4px;color:var(--muted)}`,
})
export class SessionPage {
  readonly t = inject(Training); readonly ready = inject(Data).ready; readonly moving = signal(false); private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly router = inject(Router); private readonly location = inject(Location); private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);
  /** La ficha abierta va en la dirección: así «Atrás» la cierra, y al recargar sigue ahí. */
  readonly open = computed(() => { const id = this.query()?.get('ficha'); return id ? this.t.card(id) : null; }); private pushed = false;
  readonly adding = computed(() => !!this.query()?.has('anadir')); readonly chosen = computed(() => new Set(this.t.cards().map((c) => c.item.exercise)));
  go(queryParams: Record<string, string | number>) { this.pushed = true; void this.router.navigate([], { queryParams }); }
  async finish() { const id = await this.t.finish(); if (id) void this.router.navigate(['/hecha', id]); }
  hide() {
    if (this.pushed) this.location.back(); else void this.router.navigate([], { queryParams: {}, replaceUrl: true }); this.pushed = false;
  }
  /** Al cerrarse la ficha, también con «Atrás», el foco vuelve al ejercicio del que salió. */
  private from = '';
  constructor() {
    const { black } = inject(Look), music = inject(Music); effect(() => black.set(!!this.t.active() && !!music.song() && !this.adding())); inject(DestroyRef).onDestroy(() => black.set(false));
    effect(() => {
      const c = this.open(), id = this.from; this.from = c?.item.id ?? ''; if (c || !id) return;
      setTimeout(() => this.host.querySelectorAll<HTMLElement>('session-card .open')[this.t.cards().findIndex((x) => x.item.id === id)]?.focus({ preventScroll: true }));
    });
  }
  /** Al recolocar la pastilla el navegador suelta el foco del botón: se le devuelve, o al otro si ya no se puede seguir. */
  async shift(i: number, by: number) {
    const id = this.t.cards()[i].item.id, side = by < 0 ? 0 : 1; await this.t.move(i, by);
    setTimeout(() => { const b = this.host.querySelectorAll('session-card')[this.t.cards().findIndex((c) => c.item.id === id)]?.querySelectorAll<HTMLButtonElement>('.move button'); if (b) (b[side].disabled ? b[1 - side] : b[side]).focus(); });
  }
}
