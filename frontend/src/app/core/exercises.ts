import { computed, inject, Injectable } from '@angular/core';
import { CATALOG, fromOwn, type Exercise } from '@shared/src/exercises.js';
import { Data } from './data';

/** Los ejercicios que se pueden elegir: los propios y los del catálogo. */
@Injectable({ providedIn: 'root' })
export class Exercises {
  private readonly rows = inject(Data).list<{ id: string }>('exercise');
  readonly own = computed(() => this.rows().map(fromOwn)); readonly all = computed<Exercise[]>(() => [...this.own(), ...CATALOG]);
  private readonly byId = computed(() => new Map(this.all().map((x) => [x.id, x])));
  /** Nulo si es propio y aún no ha llegado a este dispositivo. */
  get(id: string) { return this.byId().get(id) ?? null; }
}
