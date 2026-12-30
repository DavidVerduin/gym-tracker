import { Location } from '@angular/common';
import { computed, effect, ElementRef, inject, type Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import type { Row } from '@shared/src/plan.js';
import type { Past } from '@shared/src/training.js';
import type { View } from './training';

/** Una lista de ejercicios que se puede cambiar: la de la sesión en marcha, la de una ya hecha o la de una preparada, donde no se marca nada. `past`: lo hecho antes de cada ejercicio. */
export interface Source { cards: Signal<View[]>; card(id: string): View | null; move(from: number, by: number): Promise<unknown>; drop(id: string): Promise<unknown>; past(exercise: string): Past[]; mark?(id: string, pick: (c: View) => Row[]): Promise<unknown> }

/** Lo que se abre sobre una lista de ejercicios: la ficha de uno o el buscador. Va en la dirección: así «Atrás» lo cierra, y al recargar sigue ahí. */
export function panels(from: Source) {
  const router = inject(Router), location = inject(Location), host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, query = toSignal(inject(ActivatedRoute).queryParamMap); let pushed = false, last = '';
  const open = computed(() => { const id = query()?.get('ficha'); return id ? from.card(id) : null; }), adding = computed(() => !!query()?.has('anadir'));
  const go = (queryParams: Record<string, string | number | null>, replaceUrl = false) => router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl });
  const at = (id: string) => from.cards().findIndex((c) => c.item.id === id);
  // Al cerrarse la ficha, también con «Atrás», el foco vuelve al ejercicio del que salió.
  effect(() => { const c = open(), id = last; last = c?.item.id ?? ''; if (!c && id) setTimeout(() => host.querySelectorAll<HTMLElement>('session-card .open')[at(id)]?.focus({ preventScroll: true })); });
  return {
    open, adding,
    show(what: { ficha: string } | { anadir: 1 }) { pushed = true; void go(what); },
    hide() { if (pushed) location.back(); else void go({ ficha: null, anadir: null }, true); pushed = false; },
    /** Al recolocar la pastilla el navegador suelta el foco del botón: se le devuelve, o al otro si ya no se puede seguir. */
    async shift(i: number, by: number) {
      const id = from.cards()[i].item.id, side = by < 0 ? 0 : 1; await from.move(i, by);
      setTimeout(() => { const b = host.querySelectorAll('session-card')[at(id)]?.querySelectorAll<HTMLButtonElement>('.move button'); if (b) (b[side].disabled ? b[1 - side] : b[side]).focus(); });
    },
  };
}
/** Cómo se colocan la lista, lo que tiene encima y lo que se abre sobre ella. */
export const LIST = `:host{display:flex;flex-direction:column;height:100dvh} main{flex:1;min-height:0;width:100%;max-width:720px;margin:0 auto} main:not(.page){position:relative;display:flex;flex-direction:column}
  .strip{display:flex;align-items:center;gap:12px;padding:4px 16px;color:var(--muted);font-size:.875rem;font-weight:500} .strip button{min-height:44px;padding:0 4px;border:0;background:none;color:var(--accent);font-weight:600;font-size:.9375rem}
  ul{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;list-style:none;padding:2px 16px 16px;display:grid;gap:10px;align-content:start} .end .act{flex-wrap:wrap} .end .btn{flex:1 1 9rem} .first{padding:18px 4px;color:var(--muted)}`;
