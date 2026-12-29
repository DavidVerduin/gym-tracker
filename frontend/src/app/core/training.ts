import { computed, inject, Injectable, signal } from '@angular/core';
import type { Change } from '@shared/client/engine.js';
import type { Exercise } from '@shared/src/exercises.js';
import { isReady, loadText } from '@shared/src/load.js';
import type { Done } from '@shared/src/plan.js';
import { activeOf, cardsOf, isFull, log, move, pastOf, setsOf, type Card, type Item, type Session } from '@shared/src/training.js';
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

  private last: Promise<unknown> = Promise.resolve();
  /** Guarda y, si se da un texto, lo dice y deja deshacerlo unos segundos. Van en fila, y cada uno se calcula cuando le toca: dos toques seguidos no parten del mismo dato. */
  act(build: () => Change[], text?: string | (() => string)) { const r = this.last.then(() => this.save(build, text)); this.last = r; return r; }
  private async save(build: () => Change[], say?: string | (() => string)) {
    try {
      const text = typeof say === 'function' ? say() : say, r = await this.data.run(build()); if (!r) return null;
      if (text) this.toast.show(text, false, { name: 'Deshacer', run: () => void this.toast.try(() => this.data.undo(r.group)) });
      return r;
    } catch (e: any) { this.toast.show(e?.message || 'No se ha podido guardar', true); return null; }
  }
  /** Un toque: la siguiente serie, con lo previsto. */
  one(id: string) {
    const c = () => this.card(id)!, next = () => c().rows.find((x) => !x.id);
    return this.act(() => { const r = next(); return r ? log(c(), [r], Date.now()) : []; }, () => { const r = next(); return r ? `${c().x.name}, serie ${c().rows.indexOf(r) + 1}: ${loadText(r, c().x.measure)}` : ''; });
  }
  move(from: number, by: number) { return this.act(() => move(this.cards(), from, from + by)); }
  card(id: string) { return this.cards().find((c) => c.item.id === id) ?? null; }
  private readonly by = computed(() => setsOf(this.sets()));
  /** Lo hecho de un ejercicio antes de la sesión en marcha, de lo más nuevo a lo más antiguo. */
  past(exercise: string) { return pastOf(exercise, this.sessions(), this.items(), this.by(), this.active()?.id); }
}
