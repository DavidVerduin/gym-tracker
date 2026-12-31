import { computed, inject, Injectable } from '@angular/core';
import { randomId } from '@shared/client/engine.js';
import { isCardio } from '@shared/src/cardio.js';
import type { Exercise } from '@shared/src/exercises.js';
import { isReady, setsText } from '@shared/src/load.js';
import { finished, type When } from '@shared/src/past.js';
import { add, begin, drop, log, move, planFor, type Todo } from '@shared/src/training.js';
import type { Source } from './panels';
import { Routes } from './routes';
import { listed, nameOf, nextRow, sayNext, Training, type View } from './training';

/** Las sesiones ya hechas: apuntarlas después, corregirlas o borrarlas. Nada de esto toca la que esté en marcha ni el cronómetro. */
@Injectable({ providedIn: 'root' })
export class History {
  private readonly t = inject(Training); private readonly routes = inject(Routes);
  /** Todas, de la más nueva a la más antigua, con lo que se hizo y el dibujo de su ruta, si se grabó. Se reparten los ejercicios una sola vez: con años de datos, buscarlos sesión a sesión tarda. */
  readonly all = computed(() => {
    const by = this.t.by(), of = new Map<string, { id: string; exercise: string; order: number }[]>(); for (const i of this.t.items()) if (by.has(i.id)) { const l = of.get(i.session); if (l) l.push(i); else of.set(i.session, [i]); }
    return finished(this.t.sessions()).map((s) => { const l = (of.get(s.id) ?? []).sort((a, b) => a.order - b.order); let shape: string | null = null; for (const i of l) for (const x of by.get(i.id)!) shape ??= this.routes.shape(x.id); const x = l.length === 1 ? this.t.exercise(l[0].exercise) : null;
      // Una salida suelta ya lleva su nombre: lo que falta por saber es cuánto fue.
      return { s, shape, about: x && isCardio(x.measure) && x.name === s.name ? setsText([...by.get(l[0].id)!].sort((a, b) => a.slot - b.slot), x.measure).split(' · ').slice(0, 2).join(' · ') : listed(l.map((i) => this.t.exercise(i.exercise).name), 'Nada apuntado') }; });
  });
  /** Guarda una que ya pasó y dice cuál es, para seguir apuntándola. */
  async create({ start, end }: When, todo: () => Todo[], name = nameOf(start), template?: string) { const id = randomId(); return (await this.t.act(() => begin({ id, name, start, end, template }, todo()))) ? id : null; }

  /** Una sesión terminada, para cambiarla con las mismas piezas que la que está en marcha. Al apuntar, las series llevan la hora de la sesión. */
  edit(id: () => string) {
    const s = computed(() => this.t.sessions().find((x) => x.id === id() && x.end) ?? null), cards = computed<View[]>(() => (s() ? this.t.cardsOf(id()) : [])), card = (item: string) => cards().find((c) => c.item.id === item) ?? null, done = computed(() => cards().reduce((a, c) => a + c.done, 0));
    /** Lo previsto que se puede dar por hecho: lo que tiene todos sus datos. */
    const ready = (c: View) => c.rows.filter((r) => !r.id && isReady(r, c.x.measure)), short = () => cards().filter((c) => !c.full && ready(c).length < c.rows.length - c.done).map((c) => c.x.name);
    const mark = (item: string, pick: (c: View) => View['rows'], text?: () => string) => this.t.act(() => { const c = card(item); return c ? log(c, pick(c), s()!.start) : []; }, text);
    return {
      s, cards, card, done, mark, past: (exercise: string) => this.t.past(exercise, s() ?? undefined),
      move: (from: number, by: number) => this.t.act(() => move(cards(), from, from + by)),
      drop: (item: string) => { const name = card(item)?.x.name; return this.t.act(() => { const c = card(item); return c ? drop([c]) : []; }, `${name}, quitado`); },
      add: (x: Exercise) => this.t.act(() => { const p = this.t.past(x.id, s()!)[0]; return add(id(), [{ exercise: x.id, plan: planFor(p, x.measure), rest: p?.item.rest }], (cards().at(-1)?.item.order ?? -1) + 1); }, `${x.name}, añadido`),
      one: (item: string) => mark(item, (c) => c.rows.filter((r) => r === nextRow(c)), () => sayNext(card(item))),
      /** Cuántas series se pueden dar por hechas de una vez. */
      waiting: computed(() => cards().reduce((a, c) => a + ready(c).length, 0)),
      whole: () => this.t.act(() => cards().flatMap((c) => log(c, ready(c), s()!.start)), () => { const l = short(); return l.length ? `Apuntado. Falta poner cuánto en ${l.join(', ')}` : 'Todo apuntado'; }),
      rename: (name: string) => this.t.act(() => [{ do: 'edit', id: id(), changes: { name } }]),
      /** Cambia cuándo fue. Si el nombre era el del día, pasa a ser el del nuevo. */
      when: ({ start, end }: When) => this.t.act(() => { const o = s(); if (!o || (o.start === start && o.end === end)) return []; const name = nameOf(start); return [{ do: 'edit', id: id(), changes: { start, end, ...(o.name === nameOf(o.start) && name !== o.name ? { name } : {}) } }]; }),
      remove: (text?: string) => { const name = s()?.name; return this.t.act(() => (s() ? drop(cards(), id()) : []), text ?? `${name}, borrada`); },
    } satisfies Source & Record<string, unknown>;
  }
}
