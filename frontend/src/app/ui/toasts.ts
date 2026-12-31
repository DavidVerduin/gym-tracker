import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Toast } from '../core/toast';

/** Los avisos. Se van solos, y antes si se deslizan hacia un lado. */
@Component({
  selector: 'ui-toasts', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div role="status">@for (i of t.items(); track i.id) { <p [class.bad]="i.bad" [class.held]="held?.id === i.id" [style.transform]="pull()?.id === i.id ? 'translateX(' + pull()!.x + 'px)' : null" [style.opacity]="pull()?.id === i.id ? fade() : null" (pointerdown)="grab($event, i.id)" (pointermove)="drag($event)" (pointerup)="drop($event)" (pointercancel)="drop()" (touchend)="moved && $event.preventDefault()"><span>{{ i.text }}</span>@if (i.action; as a) { <button type="button" (click)="press(i.id, a.run)">{{ a.name }}</button> }</p> }</div>`,
  // Recién salido no se puede tocar: el segundo de dos toques seguidos en «+1» caería en «Deshacer». Con `!important`, también para quien ha quitado las animaciones: no se mueve nada.
  styles: `@keyframes wait{from,to{pointer-events:none}} div{position:fixed;inset:auto 16px calc(12px + var(--bottom) + var(--dock,0px));z-index:8;display:grid;gap:8px;max-width:560px;margin:0 auto;pointer-events:none}
    p{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:52px;padding:6px 6px 6px 16px;border-radius:16px;background:var(--text);color:var(--bg);font-weight:600;font-size:.9375rem;line-height:1.3;pointer-events:auto;touch-action:pan-y;user-select:none;transition:transform .16s,opacity .16s;animation:wait .4s!important} .held{transition:none} .bad{background:var(--bad);color:var(--surface)}
    button{min-height:44px;padding:0 14px;border:0;border-radius:12px;background:var(--bg);color:var(--text);font-weight:700}`,
})
export class Toasts {
  readonly t = inject(Toast);
  /** El aviso que se está deslizando y cuánto se ha movido. */
  readonly pull = signal<{ id: number; x: number } | null>(null); held: { id: number; x: number; finger: number } | null = null;
  /** El dedo se ha movido: no es un toque. Se le dice también al móvil, que si no lo da por bueno donde se levanta: en el botón o, ya apartado el aviso, en la música que hay detrás. */ moved = false;
  fade() { return Math.max(0.2, 1 - Math.abs(this.pull()!.x) / 320); }
  grab(e: PointerEvent, id: number) { if (e.button) return; this.held = { id, x: e.clientX, finger: e.pointerId }; this.moved = false; }
  drag(e: PointerEvent) {
    const h = this.held, x = h ? e.clientX - h.x : 0; if (h?.finger !== e.pointerId || (!this.moved && Math.abs(x) < 10)) return;
    if (!this.moved) { this.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
    this.pull.set({ id: h.id, x });
  }
  /** Con `e`, se levanta el dedo; sin él, el gesto se ha cancelado. */
  drop(e?: PointerEvent) {
    const h = this.held, x = e && h?.finger === e.pointerId ? e.clientX - h.x : 0;
    if (h && Math.abs(x) >= 10) { this.moved = true; this.pull.set({ id: h.id, x }); } // si va muy deprisa, puede que solo se sepa dónde empieza y dónde acaba: tampoco es un toque
    const p = this.pull(); this.held = null; setTimeout(() => { this.moved = false; }, 300); if (!p) return; // el toque del botón llega justo después de soltar
    if (!e || Math.abs(p.x) < 60) return this.pull.set(null);
    this.pull.set({ id: p.id, x: Math.sign(p.x) * innerWidth }); setTimeout(() => { this.t.close(p.id); this.pull.set(null); }, 160);
  }
  /** Al deslizar desde el propio botón no se pulsa. */
  press(id: number, run: () => void) { if (this.moved) return; this.t.close(id); run(); }
}
