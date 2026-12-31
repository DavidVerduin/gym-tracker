import { Injectable, signal } from '@angular/core';
import { isOver, over } from '@shared/src/tours.js';

const KEY = 'gym.tutoriales';
/** Qué tutoriales han salido ya en este dispositivo. */
@Injectable({ providedIn: 'root' })
export class Tours {
  /** Cambia al pedir que salgan otra vez. */ readonly round = signal(0); private spare: string | null = null;
  // Se lee cada vez: otra pestaña puede haberlo cambiado. Sin almacén, se recuerda hasta cerrar.
  private get kept() { try { return localStorage.getItem(KEY) ?? this.spare; } catch { return this.spare; } }
  private set kept(v: string | null) { this.spare = v; try { if (v === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch { /* queda en `spare` */ } }
  over(id: string) { return isOver(this.kept, id); }
  mark(id: string) { this.kept = over(this.kept, id); }
  none() { this.kept = '*'; }
  again() { this.kept = null; this.round.update((n) => n + 1); }
}
