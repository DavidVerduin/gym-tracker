import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { distText, isOutside } from '@shared/src/cardio.js';
import type { Exercise } from '@shared/src/exercises.js';
import { Data } from '../core/data';
import { Look } from '../core/look';
import { Music } from '../core/music';
import { LIST, panels } from '../core/panels';
import { planFor } from '@shared/src/training.js';
import { Run } from '../core/run';
import { Toast } from '../core/toast';
import { OUTSIDE, Training, type View } from '../core/training';
import { Clock } from '../ui/clock';
import { ExercisePicker } from '../ui/exercise-picker';
import { ExerciseSheet } from '../ui/exercise-sheet';
import { Forgotten } from '../ui/forgotten';
import { Icon } from '../ui/icon';
import { MusicBar } from '../ui/music';
import { Nav } from '../ui/nav';
import { RunPanel } from '../ui/run-panel';
import { SessionCard } from '../ui/session-card';
import { Start } from '../ui/start';
import { SyncBadge } from '../ui/sync-badge';

/** El panel de la sesión: arriba el cronómetro, abajo la música y en medio los ejercicios, que son lo único que se desplaza. Al correr al aire libre, en su sitio va el mapa. */
@Component({
  selector: 'page-session', imports: [Clock, ExercisePicker, ExerciseSheet, Forgotten, Icon, MusicBar, Nav, RunPanel, SessionCard, Start, SyncBadge], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock [small]="!!p.open() || !!out()" [run]="run.open() ? 'on' : out() ? 'before' : null" [inert]="p.adding()" (begin)="begin()" (end)="end()"><sync-badge/></ui-clock>
    @if (out(); as x) { <main class="out"><h1 class="sr">{{ x.name }}</h1>@defer { <run-panel [x]="x" (list)="hide()" (hand)="hand()" (swap)="swap($event)"/> }</main><ui-music/> }
    @else if (t.active(); as a) { <main [inert]="p.adding()"><h1 class="sr">{{ a.name }}</h1>
      @if (run.open()) { <button type="button" class="going" (click)="show(run.item()!)"><ui-icon name="here"/><span>{{ going() }}</span>Ver el mapa</button> }
      <div class="strip" [inert]="!!p.open()"><span>{{ t.full() }} de {{ t.cards().length }}</span><div aria-hidden="true">@for (c of t.cards(); track c.item.id) { <b><i [class.full]="c.full" [style.width.%]="(100 * c.done) / c.rows.length"></i></b> }</div><button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button></div>
      <ul aria-label="Ejercicios de la sesión" [class.busy]="busy()" [inert]="!!p.open()">@for (c of t.cards(); track c.item.id; let i = $index, f = $first, l = $last) { <li><session-card [c]="c" [moving]="moving()" [first]="f" [last]="l" (one)="t.one(c.item.id)" (open)="open(c)" (move)="p.shift(i, $event)"/></li> } @empty { <li class="first">Añade el primer ejercicio. Entrará con lo que hiciste la última vez.</li> }<li class="end"><div class="act"><button type="button" class="btn" [class.primary]="!t.cards().length" (click)="p.show({ anadir: 1 })"><ui-icon name="plus"/>Añadir ejercicio</button><button type="button" class="btn" (click)="finish()"><ui-icon name="check"/>Terminar sesión</button></div><ui-nav class="inline"/></li></ul>@if (p.open(); as c) { <exercise-sheet [c]="c" (closed)="p.hide()"/> }</main><ui-music [inert]="p.adding()"/>@if (p.adding()) { <exercise-picker [cards]="t.cards()" (pick)="add($event)" (closed)="p.hide()"/> }@if (!run.open()) { <ui-forgotten (finish)="finish()"/> } }
    @else { <main class="page">@if (ready()) { <ui-start (out)="away()"/> }</main><ui-nav/> }`,
  styles: [LIST, `.out{display:flex;flex-direction:column} .going{display:flex;align-items:center;gap:10px;min-height:48px;margin:0 16px 4px;padding:4px 14px;border:0;border-radius:14px;background:var(--accent);color:var(--accent-ink);font-weight:700} .going span{flex:1;min-width:0;text-align:left} .page{overflow-y:auto;padding-top:20px} .strip div{flex:1;display:flex;gap:4px} .strip b{flex:1;height:7px;border-radius:9px;background:var(--raised);overflow:hidden} .strip i{display:block;height:100%;background:var(--accent)} .strip i.full{background:var(--ok)} .busy{pointer-events:none} .end{margin:4px -16px -16px} .end .act{padding:0 16px 14px}`],
})
export class SessionPage {
  readonly t = inject(Training); readonly ready = inject(Data).ready; readonly moving = signal(false);
  private readonly router = inject(Router); private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement; readonly p = panels(this.t);
  readonly run = inject(Run); private readonly toast = inject(Toast); private readonly location = inject(Location); private readonly query = toSignal(inject(ActivatedRoute).queryParamMap); private pushed = false;
  /** El ejercicio que se hace al aire libre, si se está en su mapa: el que se graba o el que se va a empezar. Va en la dirección, como la ficha: «Atrás» vuelve a los ejercicios. */
  readonly out = computed<Exercise | null>(() => {
    const id = this.query()?.get('ruta'); if (!id || !this.run.can) return null; const item = this.run.item(); if (item) return this.t.card(item)?.x ?? this.t.exercise(OUTSIDE[this.run.state()!.kind]!);
    const c = this.t.card(id); return c && !c.full && isOutside(c.x.measure) ? c.x : null;
  });
  readonly going = computed(() => `${this.t.card(this.run.item() ?? '')?.x.name ?? 'Ruta'} · ${distText(Math.floor(this.run.dist() / 10) * 10)}`);
  /** Mientras la lista se recoloca no se puede tocar: el segundo de dos toques seguidos caería en otro ejercicio. */
  readonly busy = signal(false);
  constructor() {
    const { black } = inject(Look), music = inject(Music); effect(() => black.set(!!this.t.active() && !!music.song() && !this.p.adding())); inject(DestroyRef).onDestroy(() => black.set(false));
    // Al abrir la aplicación con una ruta en marcha se vuelve a ella. Si se sale del mapa a propósito, no se insiste.
    let back = false; effect(() => { const id = this.run.item(); if (!this.run.state() || back) return; back = true; if (id) untracked(() => this.show(id, true)); });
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
  async finish() { if (this.run.open()) { this.toast.show('Antes, termina la ruta', true); this.show(this.run.item()!); return; } const id = await this.t.finish(); if (id) void this.router.navigate(['/hecha', id]); }

  private go(queryParams: Record<string, string | null>, replaceUrl = false) { return this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl }); }
  /** Enseña el mapa de un ejercicio. */
  show(ruta: string, replace = false) { this.pushed = !replace; void this.go({ ruta, ficha: null, anadir: null }, replace); }
  hide() { if (this.pushed) this.location.back(); else void this.go({ ruta: null }, true); this.pushed = false; }
  private maps(c: View | null) { return !!c && this.run.can && !c.full && isOutside(c.x.measure); }
  open(c: View) { if (this.maps(c)) this.show(c.item.id); else this.p.show({ ficha: c.item.id }); }
  async add(x: Exercise) { const had = new Set(this.t.cards().map((c) => c.item.id)); await this.t.add(x); const c = this.t.cards().find((c) => !had.has(c.item.id)); if (this.maps(c ?? null)) this.show(c!.item.id, true); }
  /** «Salir a correr»: una sesión solo con eso, ya en el mapa. Donde no se puede grabar, se apunta a mano. */
  async away() {
    const exercise = OUTSIDE.outdoor!, x = this.t.exercise(exercise); if (!this.run.can) return void this.router.navigate(['/cardio', exercise]);
    await this.t.start(() => x.name, () => [{ exercise, plan: planFor(this.t.past(exercise)[0], x.measure) }]); const c = this.t.cards()[0]; if (c) this.show(c.item.id);
  }
  private get here() { return this.query()?.get('ruta') ?? ''; }
  hand() { void this.go({ ruta: null, ficha: this.here }, true); }
  private changing: Promise<unknown> = Promise.resolve();
  async swap(exercise: string) { const x = this.t.exercise(exercise), a = this.t.active(), alone = this.t.cards().length === 1 && a?.name === this.out()?.name; this.changing = this.t.swap(this.here, exercise, alone ? { id: a!.id, name: x.name } : undefined); }
  /** Si se acaba de elegir otra cosa, antes tiene que quedar apuntada: de ella depende cómo se graba. */
  async begin() { await this.changing; const x = this.out(); if (x) await this.run.start(this.here, x.measure); }
  /** Si la sesión era solo esto, también se termina. */
  async end() {
    const r = await this.run.finish(); if (!r) return; const l = this.t.cards(), done = l.length === 1 && l[0].full ? await this.t.finish() : null;
    void this.router.navigate(r.route ? ['/ruta', r.set] : done ? ['/hecha', done] : ['/'], { replaceUrl: true });
  }
}
