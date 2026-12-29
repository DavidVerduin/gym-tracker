import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input } from '@angular/core';
import { Look } from '../core/look';
import { Stopwatch } from '../core/stopwatch';
import { Icon } from './icon';

/** La banda del cronómetro: cifras muy grandes, y de otro color cuando está en marcha para distinguirlo de lejos. */
@Component({
  selector: 'ui-clock', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<section aria-label="Cronómetro" [class.run]="t.running()" [class.small]="small()"><div class="top"><ng-content/></div>
    <div class="time" role="timer" [class.long]="chars().length > 5" [attr.aria-label]="t.text()">@for (c of chars(); track $index) { <i aria-hidden="true" [class.c]="c === ':'">{{ c }}</i> }</div>
    <div class="ctl"><button type="button" (click)="t.reset()"><ui-icon name="reset"/>Reiniciar</button><button type="button" class="main" (click)="t.toggle()"><ui-icon [name]="t.running() ? 'pause' : 'play'"/>{{ t.running() ? 'Pausa' : t.started() ? 'Seguir' : 'Iniciar' }}</button></div>
    @if (!t.allowed() && t.started()) { <p class="hint"><span>Sin permiso para notificaciones, el tiempo solo se ve aquí dentro. Sigue contando igual.</span><button type="button" (click)="t.allow()">Permitir</button></p> }</section>`,
  styles: `section{background:var(--raised);padding:calc(10px + var(--top)) 16px 14px;transition:background .2s} .run{background:var(--accent);color:var(--accent-ink)}
    .top{display:flex;justify-content:space-between;gap:12px;font-size:.875rem;font-weight:600} .top:empty{display:none}
    .time{display:flex;justify-content:center;font:800 min(clamp(84px,31vw,136px),20vh)/.95 var(--display);margin:4px 0 8px;letter-spacing:-.01em} .time.long{font-size:min(23vw,100px,20vh)}
    i{font-style:normal;width:.62em;text-align:center} i.c{width:.3em}
    .ctl{display:grid;grid-template-columns:1fr 1fr;gap:10px} button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:52px;border:0;border-radius:16px;font-weight:700;background:color-mix(in srgb,currentColor 12%,transparent)}
    .main{background:var(--accent);color:var(--accent-ink)} .run .main{background:var(--accent-ink);color:var(--accent)}
    /* Con una ficha abierta en un móvil bajo, deja sitio para escribir. */
    @media(max-height:720px){.small .time{font-size:60px;margin:0 0 6px} .small button{min-height:44px}}
    .hint{display:flex;align-items:center;gap:12px;margin-top:10px;font-size:.875rem;line-height:1.3} .hint button{min-height:44px;padding:0 14px}`,
})
export class Clock {
  readonly small = input(false); readonly t = inject(Stopwatch); readonly chars = computed(() => [...this.t.text()]);
  constructor() { const { top } = inject(Look); effect(() => top.set(this.t.running() ? 'accent' : 'raised')); inject(DestroyRef).onDestroy(() => top.set('bg')); }
}
