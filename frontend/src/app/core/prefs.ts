import { computed, inject, Injectable } from '@angular/core';
import { PREFS_ID } from '@shared/src/schema.js';
import { Data } from './data';

export interface Choices { theme?: string; awake?: boolean; program?: string | null; watch?: string; target?: number }
/** Los ajustes de la persona. Viajan con su cuenta, así que son los mismos en todos sus dispositivos. */
@Injectable({ providedIn: 'root' })
export class Prefs {
  private readonly data = inject(Data); private readonly rows = this.data.list<Choices>('prefs');
  /** Solo lo que se ha elegido alguna vez. */
  readonly all = computed<Choices>(() => this.rows()[0] ?? {});
  set(fields: Choices) { return this.data.run([{ do: 'set', entity: 'prefs', id: PREFS_ID, fields }]); }
}
