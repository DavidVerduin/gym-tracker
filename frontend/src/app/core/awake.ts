import { computed, effect, inject, Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Prefs } from './prefs';
import { Screen } from './screen';
import { Training } from './training';

/** Pantalla encendida durante la sesión, salvo que se quite en Ajustes. Si la sesión parece olvidada, se deja apagar. */
@Injectable({ providedIn: 'root' })
export class Awake {
  private readonly t = inject(Training); private readonly prefs = inject(Prefs); private lock: Promise<WakeLockSentinel | null> | null = null;
  readonly wanted = computed(() => this.prefs.all().awake ?? true); private readonly on = computed(() => this.wanted() && !!this.t.active() && !this.t.forgotten());
  constructor() {
    effect(() => { const on = this.on(); if (Capacitor.isNativePlatform()) void Screen.awake({ on }).catch(() => {}); else void this.web(on); });
    // El navegador lo suelta al cambiar de pestaña: se vuelve a pedir al regresar.
    document.addEventListener('visibilitychange', () => { if (!document.hidden && !Capacitor.isNativePlatform()) { this.lock = null; void this.web(this.on()); } });
  }
  private async web(on: boolean) {
    if (on) this.lock ??= navigator.wakeLock?.request('screen').catch(() => null) ?? null;
    else { const l = this.lock; this.lock = null; await (await l)?.release(); }
  }
  set(awake: boolean) { return this.prefs.set({ awake }); }
}
