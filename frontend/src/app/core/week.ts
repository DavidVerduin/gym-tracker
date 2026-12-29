import { computed, inject, Injectable } from '@angular/core';
import { coverage, missing, type Muscle } from '@shared/src/coverage.js';
import { MUSCLES, watched } from '@shared/src/muscles.js';
import { PREFS_ID } from '@shared/src/schema.js';
import { Exercises } from './exercises';
import { Plans } from './plans';
import { Prefs } from './prefs';
import { Programs } from './programs';
import { Training } from './training';

export type { Muscle };
/** Qué músculos se trabajan esta semana y cuáles se quedan fuera. */
@Injectable({ providedIn: 'root' })
export class Week {
  private readonly exercises = inject(Exercises); private readonly plans = inject(Plans); private readonly prefs = inject(Prefs); private readonly programs = inject(Programs); private readonly t = inject(Training);
  /** Los que vigila el aviso. */
  readonly watch = computed(() => watched(this.prefs.all().watch));
  toggle(m: string) { return this.t.act(() => { const l = this.watch(); return [{ do: 'set', entity: 'prefs', id: PREFS_ID, fields: { watch: Object.keys(MUSCLES).filter((x) => (x === m ? !l.includes(x) : l.includes(x))).join() } }]; }); }
  /** La semana mientras se prepara una sesión: lo hecho desde el lunes, ella misma y las que quedan de su grupo o, si va suelta, del que se sigue. */
  of(id: string): Muscle[] {
    const p = this.programs.get(this.plans.get(id)?.program ?? '') ?? this.programs.active();
    return coverage({ id, planned: (x) => this.plans.cardsOf(x).map((c) => [c.x, c.rows.length]), templates: p ? this.programs.of(p.id) : [], perWeek: p?.perWeek ?? 0, sessions: this.t.sessions(), items: this.t.items(), sets: this.t.sets(), exercise: (x) => this.exercises.get(x), now: Date.now() });
  }
  missing(week: Muscle[]) { return missing(week, this.watch()); }
}
