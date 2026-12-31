import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { place, tourOf, type Step } from '@shared/src/tours.js';
import { filter, map } from 'rxjs';
import { Run } from '../core/run';
import { Toast } from '../core/toast';
import { Tours } from '../core/tours';
import { Training } from '../core/training';

/** Lo primero que hay a la vista de lo que dice un selector. */
const find = (at: string) => [...document.querySelectorAll<HTMLElement>(at)].find((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && e.checkVisibility({ visibilityProperty: true }); }) ?? null;
/** Lo que se deja alrededor de lo señalado. */
const ROOM = 6;

/**
 * El tutorial de la pantalla: la primera vez que se entra, señala lo importante, de uno en uno. Se quita con «Saltar», «Atrás» o Escape.
 * Es una ventana encima de todo: lo que haya en marcha sigue. No sale con otra ventana abierta, sobre la animación de inicio ni con una ruta grabándose.
 */
@Component({
  selector: 'ui-tour', changeDetection: ChangeDetectionStrategy.OnPush, host: { '[attr.data-over]': 'quiet()' },
  template: `<dialog #box aria-labelledby="tour-title" aria-describedby="tour-text" (close)="closed()" (click)="$event.target === box && next()"><i #hole aria-hidden="true"></i>
    <section #tip><div aria-live="polite"><header><h2 id="tour-title">{{ step()?.title }}</h2>@if (steps().length > 1) { <span>{{ n() + 1 }} de {{ steps().length }}</span> }</header><p id="tour-text">{{ step()?.text }}</p></div>
      <div class="act"><button type="button" class="btn all" (click)="none()">Saltar todos</button>@if (!last()) { <button type="button" class="btn" (click)="box.close()">Saltar</button> }<button type="button" class="btn primary" autofocus (click)="next()">{{ last() ? 'Entendido' : 'Siguiente' }}</button></div></section></dialog>`,
  styles: `dialog{inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:calc(12px + var(--top)) 12px calc(12px + var(--bottom));border-radius:0;background:none;overflow:hidden} dialog::backdrop{background:none}
    i{position:fixed;border-radius:18px;box-shadow:0 0 0 3px #fff,0 0 0 200vmax #000000a6;pointer-events:none} i,section{transition:left .22s,top .22s,width .22s,height .22s}
    section{position:fixed;display:grid;gap:14px;width:min(100vw - 24px,360px);max-height:calc(100dvh - 24px);overflow-y:auto;padding:16px;border-radius:20px;background:var(--surface);color:var(--text);box-shadow:0 8px 30px #0006}
    header{display:flex;align-items:baseline;gap:10px} h2{flex:1;min-width:0;overflow-wrap:anywhere} span{color:var(--muted);font-size:.875rem;white-space:nowrap} p{margin-top:6px} .act{flex-wrap:wrap;gap:8px} .act .btn{flex:1 1 auto;min-height:48px;padding:8px 10px} .all{background:none;color:var(--muted)}
    @media (max-width:359px),(max-height:639px){section{gap:10px;padding:14px} p{margin-top:4px} .act{gap:6px} .act .btn{padding:8px 6px;font-size:.9375rem}}`,
})
export class Tour {
  private readonly tours = inject(Tours); private readonly t = inject(Training); private readonly run = inject(Run); private readonly toast = inject(Toast); private readonly router = inject(Router);
  private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box'); private readonly hole = viewChild.required<ElementRef<HTMLElement>>('hole'); private readonly tip = viewChild.required<ElementRef<HTMLElement>>('tip');
  readonly steps = signal<Step[]>([]); readonly n = signal(0); readonly step = computed(() => this.steps()[this.n()]); readonly last = computed(() => this.n() === this.steps().length - 1);
  /** El de esta pantalla, si ya había salido. */ readonly quiet = signal<string | null>(null);
  private readonly url = toSignal(this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map((e) => e.urlAfterRedirects)), { initialValue: this.router.url });
  private readonly session = computed(() => this.t.active()?.id);
  /** Dónde estaba cada lista antes de moverla para enseñar algo. */ private readonly spots = new Map<Element, number>(); private frame = 0; private lost = 0;

  constructor() {
    // Lo que hay que enseñar puede tardar en estar: se mira al cambiar de pantalla y, si aún no toca, otra vez cada vez más despacio.
    effect((clean) => {
      this.url(); this.session(); this.run.open(); this.tours.round(); let i = 0, timer = 0; untracked(() => { this.quiet.set(null); this.spots.clear(); this.shut(); });
      const look = () => { if (!untracked(() => this.open()) && ++i < 30) timer = window.setTimeout(look, Math.min(4000, 250 * 1.2 ** i)); }; timer = window.setTimeout(look, 250); clean(() => clearTimeout(timer));
    });
    afterRenderEffect(() => { if (this.step()) untracked(() => this.point()); });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }
  /** Lo enseña si toca. Cierto si ya no hay nada más que mirar en esta pantalla. */
  private open() {
    if (this.run.open()) return true; if (document.hidden || document.getElementById('inicio') || document.querySelector('dialog[open]')) return false;
    const tour = tourOf(this.url().split(/[?#]/)[0].slice(1), (at) => !!find(at)); if (!tour) return false; if (this.tours.over(tour.id)) { this.quiet.set(tour.id); return true; }
    const steps = tour.steps.filter((s) => find(s.at)); if (!steps.length) return false;
    // Ya cuenta como visto: si se cierra la aplicación a mitad, no vuelve a empezar.
    this.tours.mark(tour.id); this.n.set(0); this.steps.set(steps); this.box().nativeElement.showModal(); return true;
  }
  next() { if (this.last()) this.shut(); else this.n.update((n) => n + 1); }
  none() { this.tours.none(); this.shut(); this.toast.show('No saldrán más. En Ajustes puedes volver a verlos'); }
  private shut() { const box = this.box().nativeElement; if (box.open) box.close(); }
  closed() { cancelAnimationFrame(this.frame); this.steps.set([]); for (const [e, top] of this.spots) e.scrollTop = top; this.spots.clear(); }

  /** Pone a la vista lo que se señala, y lo sigue si se mueve. */
  private point() {
    const e = find(this.step()!.at); cancelAnimationFrame(this.frame); if (!e) return this.miss();
    for (let p = e.parentElement; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight && !this.spots.has(p)) this.spots.set(p, p.scrollTop);
    // En medio, o donde deje sitio para el texto. El margen es por las barras de arriba y de abajo.
    const root = getComputedStyle(document.documentElement), low = 12 + (parseFloat(root.getPropertyValue('--dock')) || 0);
    const go = (block: ScrollLogicalPosition) => { e.style.scrollMargin = `24px 0 calc(${low}px + var(--bottom))`; e.scrollIntoView({ block, behavior: 'instant' }); e.style.scrollMargin = ''; }; go('nearest'); const b = e.getBoundingClientRect(); if (b.top < 90 || b.bottom > innerHeight - 110) go('center');
    for (const block of ['start', 'end', 'center'] as const) { if (this.where(e).clear) break; go(block); }
    let was = ''; const follow = () => { const now = this.put(e, was); if (now === null) return this.miss(); was = now; this.frame = requestAnimationFrame(follow); }; this.lost = 0; follow();
  }
  /** Lo señalado ya no está: se pasa a lo siguiente. */
  private miss() { this.frame = requestAnimationFrame(() => { if (!this.box().nativeElement.open) return; if (++this.lost < 30 && this.step()) return this.point(); this.next(); }); }
  private put(e: HTMLElement, was: string) {
    const b = e.getBoundingClientRect(), tip = this.tip().nativeElement; if (!e.isConnected || !b.width) return null; const now = [b.left, b.top, b.width, b.height, tip.offsetWidth, tip.offsetHeight, innerWidth, innerHeight].join(); if (now === was) return now; const { hole, at } = this.where(e);
    Object.assign(this.hole().nativeElement.style, { left: `${hole.left}px`, top: `${hole.top}px`, width: `${hole.right - hole.left}px`, height: `${hole.bottom - hole.top}px` }); Object.assign(tip.style, { left: `${at.left}px`, top: `${at.top}px` }); return now;
  }
  /** El hueco de lo señalado y el sitio del texto. `clear`: si ninguno de los dos tapa al otro. */
  private where(e: HTMLElement) {
    const b = e.getBoundingClientRect(), s = getComputedStyle(this.box().nativeElement), { offsetWidth: width, offsetHeight: height } = this.tip().nativeElement, W = innerWidth, H = innerHeight;
    const hole = { left: Math.max(3, b.left - ROOM), top: Math.max(3, b.top - ROOM), right: Math.min(W - 3, b.right + ROOM), bottom: Math.min(H - 3, b.bottom + ROOM) }, at = place(hole, { width, height }, { left: 12, top: parseFloat(s.paddingTop), right: W - 12, bottom: H - parseFloat(s.paddingBottom) });
    return { hole, at, clear: b.top >= 0 && b.bottom <= H && (at.top >= hole.bottom || at.top + height <= hole.top || at.left >= hole.right || at.left + width <= hole.left) };
  }
}
