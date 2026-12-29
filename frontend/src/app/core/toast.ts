import { Injectable, signal } from '@angular/core';

interface Item { id: number; text: string; bad: boolean; action?: { name: string; run: () => void } }
/** Avisos breves, abajo. */
@Injectable({ providedIn: 'root' })
export class Toast {
  readonly items = signal<Item[]>([]);
  private n = 0;
  /** Con acción («Deshacer») sustituye al aviso anterior y dura más. */
  show(text: string, bad = false, action?: Item['action']) {
    const id = ++this.n;
    this.items.update((l) => [...(action ? [] : l.slice(-1)), { id, text, bad, action }]);
    setTimeout(() => this.close(id), action ? 7000 : bad ? 6000 : 3500);
  }
  /** Quita lo que se podía deshacer: ya no viene a cuento. */
  settle() { this.items.update((l) => l.filter((x) => !x.action)); }
  close(id: number) { this.items.update((l) => l.filter((x) => x.id !== id)); }
  /** Ejecuta una acción y enseña el error si falla. Falso en ese caso. */
  async try(fn: () => Promise<unknown>, ok?: string) {
    try { await fn(); if (ok) this.show(ok); return true; } catch (e: any) { this.show(e?.message || 'Algo ha fallado', true); return false; }
  }
}
