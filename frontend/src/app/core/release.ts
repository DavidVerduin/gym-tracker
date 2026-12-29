import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { registerPlugin } from '@capacitor/core';
import { versionName } from '@shared/src/version.js';
import { Account } from './account';
import { Data } from './data';
import { Training } from './training';

const Native = registerPlugin<{ get(): Promise<{ code: number }> }>('Version'), HOUR = 3_600_000, LATER = 'gym.version.luego';
/** Instalar la aplicación y saber si hay una versión más nueva. Nunca interrumpe: con una sesión en marcha no avisa ni recarga. */
@Injectable({ providedIn: 'root' })
export class Release {
  private readonly account = inject(Account); private readonly training = inject(Training); private readonly data = inject(Data);
  /** La APK instalada y la última publicada. Cero si no se sabe. */
  readonly installed = signal(0); private readonly latest = signal(0); private readonly waiting = signal<ServiceWorker | null>(null);
  private readonly later = signal(Number(localStorage.getItem(LATER)) || 0); private checked = 0; private accepted = false; private stale = false; private sw: ServiceWorkerRegistration | null = null;
  /** Lo que hay para actualizar ahora mismo. */
  readonly fresh = computed<'web' | 'apk' | null>(() => (this.training.active() ? null : this.waiting() ? 'web' : this.installed() && this.latest() > this.installed() ? 'apk' : null));
  /** Lo mismo, salvo que ya se haya dicho «Ahora no» a esa versión. */
  readonly notice = computed(() => (this.fresh() === 'apk' && this.later() >= this.latest() ? null : this.fresh()));
  readonly name = computed(() => versionName(this.latest())); readonly current = computed(() => (this.installed() ? versionName(this.installed()) : ''));
  /** El navegador ofrece instalar la web (Chrome y Edge). */
  readonly prompt = signal<any>(null);

  constructor() {
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.prompt.set(e); }); addEventListener('appinstalled', () => this.prompt.set(null));
    if (this.account.native) {
      Native.get().then((v) => this.installed.set(v.code)).catch(() => {});
      effect(() => { if (this.account.access()) { this.checked = 0; void this.ask(); } });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) void this.ask(); });
    } else void this.worker();
    // El servidor ya no se entiende con esta versión: se busca la nueva sin esperar a la hora.
    effect(() => { if (this.data.state() !== 'update') return; this.checked = 0; void this.ask(); this.sw?.update().catch(() => {}); });
  }
  /** La APK pregunta a su servidor, como mucho una vez cada hora. Sin red o sin cuenta, otra vez será. */
  private async ask() {
    if (!this.account.access() || Date.now() - this.checked < HOUR) return; this.checked = Date.now();
    try { this.latest.set(Number((await this.account.call<{ apk: number | null }>('GET', '/version')).apk) || 0); } catch { this.checked = 0; }
  }
  private async worker() {
    if (!('serviceWorker' in navigator)) return; // sin https el navegador no lo ofrece: funciona igual, pero no se abre sin red
    try {
      const sw = navigator.serviceWorker; let had = !!sw.controller; const r = await sw.register('/sw.js', { updateViaCache: 'none' }); this.sw = r;
      sw.addEventListener('controllerchange', () => { this.stale = had; had = true; this.reload(); }); document.addEventListener('visibilitychange', () => this.reload());
      const look = () => { if (r.waiting && sw.controller) this.waiting.set(r.waiting); };
      look(); r.addEventListener('updatefound', () => r.installing?.addEventListener('statechange', look));
      let last = Date.now(); const check = () => { if (Date.now() - last > HOUR) { last = Date.now(); r.update().catch(() => {}); } };
      setInterval(check, HOUR); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    } catch { /* igual que sin https */ }
  }
  /** La versión nueva entra en todas las pestañas a la vez. La que la aceptó cambia ya; las demás, cuando nadie las mire y no tengan nada a medias. */
  private reload() { if (this.stale && (this.accepted || (document.hidden && !this.training.active() && !document.querySelector('dialog[open],[role=dialog]')))) { this.stale = false; location.reload(); } }
  update() { this.accepted = true; this.waiting()?.postMessage('activar'); }
  skip() { if (this.fresh() === 'apk') { this.later.set(this.latest()); localStorage.setItem(LATER, String(this.latest())); } else this.waiting.set(null); }
  async install() { const p = this.prompt(); this.prompt.set(null); await p?.prompt(); }
}
