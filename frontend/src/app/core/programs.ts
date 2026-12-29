import { computed, inject, Injectable } from '@angular/core';
import { randomId, type Change } from '@shared/client/engine.js';
import type { Template, Todo } from '@shared/src/prepared.js';
import { discardProgram, doneInWeek, MAX_WEEK, templateFrom, upcoming, type Program } from '@shared/src/program.js';
import { move, recent, type Session } from '@shared/src/training.js';
import { Data } from './data';
import { Plans } from './plans';
import { Prefs } from './prefs';
import { Training } from './training';

/** Los grupos de sesiones y cuál toca. */
@Injectable({ providedIn: 'root' })
export class Programs {
  private readonly data = inject(Data); private readonly plans = inject(Plans); private readonly t = inject(Training); private readonly prefs = inject(Prefs); private readonly todos = this.data.list<Todo>('titem');
  private readonly rows = this.data.list<Program>('program'); readonly all = computed(() => [...this.rows()].sort((a, b) => a.order - b.order || (a.id < b.id ? -1 : 1)));
  /** El que se está siguiendo: el elegido o, si no se ha elegido, el primero. */
  readonly active = computed(() => this.get(this.prefs.all().program ?? '') ?? this.all()[0] ?? null);
  get(id: string) { return this.all().find((x) => x.id === id) ?? null; }
  /** Sus sesiones, en orden. */
  of(id: string) { return this.plans.all().filter((x) => x.program === id); }
  /** Las preparadas que no están en ningún grupo. */
  readonly loose = computed(() => this.plans.all().filter((x) => !x.program || !this.get(x.program)));
  next(id: string): Template | null { return upcoming(this.of(id), this.t.sessions(), 1)[0] ?? null; }
  week(p: Program) { const n = doneInWeek(this.of(p.id), this.t.sessions(), Date.now()); return `${n} de ${p.perWeek} esta semana`; }
  about(p: Program) { const l = this.of(p.id); return l.length ? l.map((x) => x.name).join(', ') : 'Sin sesiones todavía'; }
  follow(id: string) { return this.prefs.set({ program: id }); }
  draft() { return randomId(); }

  /** Un grupo, para cambiarlo. Como las sesiones, se crea con el primer cambio. */
  edit(id: () => string) {
    const saved = computed(() => this.get(id())), list = computed(() => this.of(id())), name = computed(() => saved()?.name ?? `Grupo ${this.all().length + 1}`), end = () => (list().at(-1)?.order ?? -1) + 1;
    const act = (build: () => Change[], text?: string, fields: () => Partial<Program> = () => ({})) => this.t.act(() => (this.get(id()) ? build() : [{ do: 'create', entity: 'program', id: id(), fields: { name: name(), perWeek: 3, order: (this.all().at(-1)?.order ?? -1) + 1, ...fields() } }, ...build()]), text);
    const set = (to: () => Partial<Program>) => act(() => (this.get(id()) ? [{ do: 'edit', id: id(), changes: to() }] : []), '', to), perWeek = computed(() => saved()?.perWeek ?? 3), often = (to: () => number) => set(() => ({ perWeek: Math.min(MAX_WEEK, Math.max(1, to())) }));
    return {
      saved, list, name, perWeek, create: () => act(() => []), rename: (to: string) => set(() => ({ name: to })), often: (n: number) => often(() => n), step: (by: number) => often(() => perWeek() + by),
      move: (from: number, by: number) => act(() => move(list().map((x) => ({ item: x })), from, from + by)),
      /** Mete una sesión suelta. */
      bring: (x: Template) => act(() => [{ do: 'edit', id: x.id, changes: { program: id(), order: end() } }], `${x.name}, añadida`),
      /** Prepara una igual que otra ya hecha, con lo que se hizo en ella. */
      copy: (s: Session) => act(() => templateFrom(randomId(), { name: s.name, program: id(), order: end() }, this.t.cardsOf(s.id)), `${s.name}, añadida`),
      remove: () => this.t.act(() => (this.get(id()) ? discardProgram(id(), this.plans.all(), this.todos()) : []), `${name()}, borrado`),
      /** Otro grupo con las mismas sesiones, para cambiarlo sin tocar este. */
      twin: async () => { const to = randomId(); return (await this.t.act(() => { const p = saved()!; return [{ do: 'create', entity: 'program', id: to, fields: { name: `${p.name.slice(0, 52)} (copia)`, perWeek: p.perWeek, order: (this.all().at(-1)?.order ?? -1) + 1 } }, ...list().flatMap((x, i) => templateFrom(randomId(), { name: x.name, program: to, order: i }, this.plans.cardsOf(x.id)))]; }, 'Grupo duplicado')) ? to : null; },
    };
  }
  /** Sesiones ya hechas de las que se puede sacar una preparada. */
  readonly history = computed(() => recent(this.t.sessions(), 12));
}
