import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { Training } from '../core/training';
import { Clock } from '../ui/clock';
import { MusicBar } from '../ui/music';
import { Nav } from '../ui/nav';
import { SessionCard } from '../ui/session-card';
import { SyncBadge } from '../ui/sync-badge';

/** El panel de la sesión: arriba el cronómetro, abajo la música y en medio los ejercicios, que son lo único que se desplaza. */
@Component({
  selector: 'page-session', imports: [Clock, MusicBar, Nav, SessionCard, SyncBadge], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock><span>{{ t.active() ? 'Sesión: ' + t.minutes() + ' min' : '' }}</span><sync-badge/></ui-clock>
    @if (t.active(); as a) { <main><h1 class="sr">{{ a.name }}</h1>
      <div class="strip"><span>{{ t.full() }} de {{ t.cards().length }}</span><div aria-hidden="true">@for (c of t.cards(); track c.item.id) { <b><i [class.full]="c.full" [style.width.%]="(100 * c.done) / c.rows.length"></i></b> }</div><button type="button" [attr.aria-pressed]="moving()" (click)="moving.set(!moving())">{{ moving() ? 'Hecho' : 'Ordenar' }}</button></div>
      <ul aria-label="Ejercicios de la sesión">@for (c of t.cards(); track c.item.id; let i = $index, f = $first, l = $last) { <li><session-card [c]="c" [moving]="moving()" [first]="f" [last]="l" (one)="t.one(c)" (move)="shift(i, $event)"/></li> }<li class="end"><ui-nav class="inline"/></li></ul></main><ui-music/> }
    @else { <main class="page"><h1>Gym Tracker</h1><p class="muted">No hay ninguna sesión en marcha.</p></main><ui-music/><ui-nav/> }`,
  styles: `:host{display:flex;flex-direction:column;height:100dvh} main{flex:1;min-height:0;width:100%;max-width:720px;margin:0 auto} main:not(.page){display:flex;flex-direction:column} .page{overflow-y:auto;padding-top:20px}
    .strip{display:flex;align-items:center;gap:12px;padding:4px 16px;color:var(--muted);font-size:.875rem;font-weight:500} .strip div{flex:1;display:flex;gap:4px} .strip b{flex:1;height:7px;border-radius:9px;background:var(--raised);overflow:hidden} .strip i{display:block;height:100%;background:var(--accent)} .strip i.full{background:var(--ok)}
    .strip button{min-height:44px;padding:0 4px;border:0;background:none;color:var(--accent);font-weight:600;font-size:.9375rem}
    ul{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;list-style:none;padding:2px 16px 16px;display:grid;gap:10px;align-content:start} .end{margin:14px -16px -16px}`,
})
export class SessionPage {
  readonly t = inject(Training); readonly moving = signal(false); private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Al recolocar la pastilla el navegador suelta el foco del botón: se le devuelve, o al otro si ya no se puede seguir. */
  async shift(i: number, by: number) {
    const id = this.t.cards()[i].item.id, side = by < 0 ? 0 : 1; await this.t.move(i, by);
    setTimeout(() => { const b = this.host.querySelectorAll('session-card')[this.t.cards().findIndex((c) => c.item.id === id)]?.querySelectorAll<HTMLButtonElement>('.move button'); if (b) (b[side].disabled ? b[1 - side] : b[side]).focus(); });
  }
}
