import { computed, inject, Injectable, signal } from '@angular/core';
import type { Change } from '@shared/client/engine.js';
import type { Exercise } from '@shared/src/exercises.js';
import { isReady, loadText } from '@shared/src/load.js';
import type { Done } from '@shared/src/plan.js';
import { activeOf, cardsOf, isFull, log, move, type Card, type Item, type Session } from '@shared/src/training.js';
import { Data } from './data';
import { Exercises } from './exercises';
import { Toast } from './toast';

export interface View extends Card { x: Exercise; full: boolean; next: string; ready: boolean }
/** El propio que aún no ha llegado a este dispositivo. */
const unknown = (id: string): Exercise => ({ id, name: 'Ejercicio', muscles: [], secondary: [], gear: '', measure: 'weight', photo: null, own: true, common: 0, archived: false });

/** La sesión en marcha y lo que se puede hacer con ella. Cada cambio se guarda al momento y se puede deshacer. */
@Injectable({ providedIn: 'root' })
export class Training {
  private readonly data = inject(Data); private readonly exercises = inject(Exercises); private readonly toast = inject(Toast);
  readonly sessions = this.data.list<Session>('session'); readonly items = this.data.list<Item>('item'); readonly sets = this.data.list<Done>('set');
  readonly active = computed(() => activeOf(this.sessions())); private readonly now = signal(Date.now());
  readonly cards = computed<View[]>(() => { const a = this.active(); return a ? cardsOf(a.id, this.items(), this.sets()).map((c) => this.view(c)) : []; });
  readonly full = computed(() => this.cards().filter((c) => c.full).length);
  readonly minutes = computed(() => { const a = this.active(); return a ? Math.max(0, Math.floor((this.now() - a.start) / 60_000)) : 0; });

  constructor() { const tick = () => this.now.set(Date.now()); setInterval(tick, 10_000); document.addEventListener('visibilitychange', tick); }
  private view(c: Card): View {
    const x = this.exercises.get(c.item.exercise) ?? unknown(c.item.exercise), row = c.rows.find((r) => !r.id) ?? c.rows.at(-1)!;
    return { ...c, x, full: isFull(c), next: loadText(row, x.measure), ready: isReady(row, x.measure) };
  }

  /** Guarda y, si se da un texto, lo dice y deja deshacerlo unos segundos. */
  async act(changes: Change[], text = '') {
    try {
      const r = await this.data.run(changes); if (!r) return null;
      if (text) this.toast.show(text, false, { name: 'Deshacer', run: () => void this.toast.try(() => this.data.undo(r.group)) });
      return r;
    } catch (e: any) { this.toast.show(e?.message || 'No se ha podido guardar', true); return null; }
  }
  /** Un toque: la siguiente serie, con lo previsto. */
  one(c: View) { const r = c.rows.find((x) => !x.id)!, i = c.rows.indexOf(r) + 1; return this.act(log(c, [r], Date.now()), `${c.x.name}, serie ${i}: ${loadText(r, c.x.measure)}`); }
  move(from: number, by: number) { return this.act(move(this.cards(), from, from + by)); }
}
