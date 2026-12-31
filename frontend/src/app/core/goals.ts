import { computed, inject, Injectable } from '@angular/core';
import { cardioWeek } from '@shared/src/cardio-progress.js';
import { check, goalText, type Check, type Goal } from '@shared/src/goals.js';
import { Data } from './data';
import { Exercises } from './exercises';
import { Routes } from './routes';
import { Training } from './training';

export type { Goal };
/** Una meta con lo que se lleva de ella. */
export interface GoalView extends Check { goal: Goal; text: string }
/** Las metas. Lo que se lleva de cada una se calcula de lo apuntado: aquí solo se guarda qué se quiere conseguir. */
@Injectable({ providedIn: 'root' })
export class Goals {
  private readonly exercises = inject(Exercises); private readonly t = inject(Training); private readonly routes = inject(Routes); private readonly all = inject(Data).list<Goal>('goal');
  private readonly log = computed(() => ({ sessions: this.t.sessions(), items: this.t.items(), by: this.t.by(), exercise: (id: string) => this.exercises.get(id), tracks: this.routes.track }));
  look(goal: Goal): GoalView { return { goal, text: goalText(goal, (id) => this.exercises.get(id)), ...check(goal, this.log(), Date.now()) }; }
  /** El cardio de esta semana. */ readonly week = computed(() => cardioWeek(this.log(), Date.now()));
  private readonly views = computed(() => this.all().map((g) => this.look(g)).sort((a, b) => (a.goal.due ?? '9').localeCompare(b.goal.due ?? '9') || a.goal.from - b.goal.from || (a.goal.id < b.goal.id ? -1 : 1)));
  private readonly isOver = (v: GoalView) => v.state === 'closed' || (v.goal.type === 'mark' && v.state === 'met');
  /** Por conseguir o por decidir qué se hace con ellas. Las semanales siguen aquí aunque esta semana ya esté. */
  readonly live = computed(() => this.views().filter((v) => !this.isOver(v))); readonly over = computed(() => this.views().filter(this.isOver).sort((a, b) => (b.hits.at(-1)?.at ?? b.goal.closed ?? 0) - (a.hits.at(-1)?.at ?? a.goal.closed ?? 0)));
  /** Las que se consiguieron en una sesión. */
  metIn(session: string) { return this.views().filter((v) => v.hits.some((h) => h.session === session)); }
  save(id: string | null, fields: Partial<Goal>) { return this.t.act(() => [id ? { do: 'edit', id, changes: fields } : { do: 'create', entity: 'goal', fields: { from: Date.now(), ...fields } }], id ? 'Meta cambiada' : 'Meta puesta'); }
  close(id: string) { return this.t.act(() => [{ do: 'edit', id, changes: { closed: Date.now() } }], 'Meta cerrada'); }
  remove(id: string) { return this.t.act(() => [{ do: 'delete', id }], 'Meta borrada'); }
}
