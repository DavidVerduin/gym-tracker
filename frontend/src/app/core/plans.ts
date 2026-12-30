import { computed, inject, Injectable } from '@angular/core';
import { randomId, type Change } from '@shared/client/engine.js';
import type { Exercise } from '@shared/src/exercises.js';
import { watched } from '@shared/src/muscles.js';
import { rowsOf } from '@shared/src/plan.js';
import { discard, planNow, put, type Template, type Todo } from '@shared/src/prepared.js';
import { offer, usedOf, type Offer } from '@shared/src/suggest.js';
import { move, planFor } from '@shared/src/training.js';
import { muscleSeries, seriesBetween, weekStart } from '@shared/src/week.js';
import { Data } from './data';
import { Exercises } from './exercises';
import type { Source } from './panels';
import { Photos } from './photos';
import { Prefs } from './prefs';
import { listed, Training, type Moment, type View } from './training';

/** Las sesiones preparadas. Se guardan al momento, igual que lo que se apunta. */
@Injectable({ providedIn: 'root' })
export class Plans {
  private readonly data = inject(Data); private readonly exercises = inject(Exercises); private readonly photos = inject(Photos); private readonly t = inject(Training); private readonly prefs = inject(Prefs);
  private readonly templates = this.data.list<Template>('template'); private readonly todos = this.data.list<Todo>('titem');
  readonly all = computed(() => [...this.templates()].sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1))); private readonly ids = computed(() => new Set(this.templates().map((x) => x.id)));
  get(id: string) { return this.all().find((x) => x.id === id) ?? null; } has(id: string | null | undefined) { return !!id && this.ids().has(id); }

  /** Sus ejercicios, en orden y con lo que toca hacer hoy de cada uno, o lo que tocaba en otro momento. */
  cardsOf(id: string, of?: Moment): View[] {
    return this.todos().filter((x) => x.template === id).sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1)).map((x) => { const plan = planNow(x, this.data.when(x.id, 'plan'), this.t.past(x.exercise, of)); return this.t.view({ item: { ...x, session: id, plan }, rows: rowsOf({ plan }, []), done: 0 }); });
  }
  /** Una preparada, para cambiarla. La que aún no existe se crea con el primer cambio: así, entrar y salir no deja sesiones vacías. */
  edit(id: () => string, program: () => string | undefined = () => undefined) {
    const cards = computed(() => this.cardsOf(id())), name = computed(() => this.get(id())?.name ?? `Sesión ${this.all().length + 1}`);
    const end = () => (this.all().at(-1)?.order ?? -1) + 1, act = (build: () => Change[], text?: string, fields: Partial<Template> = {}) => this.t.act(() => (this.get(id()) ? build() : [{ do: 'create', entity: 'template', id: id(), fields: { name: name(), order: end(), ...(program() ? { program: program() } : {}), ...fields } }, ...build()]), text);
    const set = (changes: Partial<Template>) => act(() => (this.get(id()) ? [{ do: 'edit', id: id(), changes }] : []), '', changes);
    const source: Source = { cards, past: (x) => this.t.past(x), card: (item) => cards().find((c) => c.item.id === item) ?? null, move: (from, by) => act(() => move(cards(), from, from + by)), drop: (item) => { const x = source.card(item)?.x.name; return act(() => (source.card(item) ? [{ do: 'delete', id: item }] : []), `${x}, quitado`); } };
    return {
      ...source, name,
      /** Entra con lo que se hizo la última vez. */
      add: (x: Exercise) => act(() => { const p = this.t.past(x.id)[0]; return put(id(), [{ exercise: x.id, plan: planFor(p, x.measure), rest: p?.item.rest }], (cards().at(-1)?.item.order ?? -1) + 1); }, `${x.name}, añadido`),
      rename: (name: string) => set({ name }),
      /** La mete en un grupo, al final, o la saca. */
      assign: (to: string | null) => set({ program: to, order: end() }),
      remove: () => this.t.act(() => (this.get(id()) ? discard(id(), this.todos()) : []), `${name()}, borrada`),
    };
  }
  start(x: Template) { return this.t.start(() => this.get(x.id)?.name ?? x.name, () => this.todo(x.id), x.id); }
  todo(id: string, of?: Moment) { return this.cardsOf(id, of).map(({ item: { exercise, plan, rest } }) => ({ exercise, plan, rest })); }
  draft() { return randomId(); }
  about(id: string) { return listed(this.cardsOf(id).map((c) => c.x.name)); }

  /** Cuántas imágenes tiene ya este dispositivo de las que necesita. Nulo si no hay servidor del que traerlas. */
  images(id: string) { return this.photos.count(this.cardsOf(id).flatMap((c) => (c.x.photo ? [c.x.photo] : []))); }
  /** Lo que se ofrece al añadir ejercicios. Lo que ya está previsto también cuenta como trabajado. */
  offer(cards: View[]): Offer {
    const now = Date.now(), done = seriesBetween(this.t.sessions(), this.t.items(), this.t.sets(), weekStart(now), weekStart(now, 1)), series = muscleSeries([...[...done].map(([id, n]) => [this.exercises.get(id), n] as [Exercise | null, number]), ...cards.map((c) => [c.x, c.rows.length - c.done] as [Exercise, number])]);
    return offer(this.exercises.all(), usedOf(this.t.sessions(), this.t.items(), this.todos()), series, watched(this.prefs.all().watch || undefined));
  }
}
