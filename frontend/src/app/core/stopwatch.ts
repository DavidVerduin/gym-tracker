import { Injectable, signal } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { clock, correct, elapsed, isTimer, reset, STOPPED, toggle, type Timer } from '@shared/src/timer.js';

/** `at`: a qué hora iba por `elapsed`. */
interface State { running: boolean; elapsed: number; allowed: boolean; at?: number }
interface NativeTimer {
  get(): Promise<State>; toggle(): Promise<State>; reset(): Promise<State>; hide(): Promise<State>; allow(): Promise<State>;
  addListener(event: 'change', f: (s: State) => void): Promise<unknown>;
}
const Native = registerPlugin<NativeTimer>('Timer'), KEY = 'gym.cronometro', ASKED = 'gym.cronometro.permiso';

/** El cronómetro. En la APK manda el de Android, que también lleva la notificación; en la web, lo guardado en el navegador. */
@Injectable({ providedIn: 'root' })
export class Stopwatch {
  readonly native = Capacitor.isNativePlatform();
  readonly running = signal(false); readonly text = signal('00:00'); readonly started = signal(false);
  /** Falso si Android no deja enseñar la notificación. */
  readonly allowed = signal(true);
  private web: Timer = STOPPED; private seen: { elapsed: number; wall: number } | null = null;
  private base = 0; private at = 0; private ticking: ReturnType<typeof setInterval> | undefined;

  constructor() {
    if (this.native) { void Native.addListener('change', (s) => this.take(s)); this.refresh(); }
    else { this.web = this.read(); addEventListener('storage', (e) => { if (e.key === KEY) { this.web = this.read(); this.seen = null; this.paint(); } }); this.paint(); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.refresh(); });
  }
  toggle() { if (!this.native) return this.save(toggle(this.fixed(), Date.now())); this.ask(Native.toggle()); }
  reset() { if (!this.native) return this.save(reset(this.web, Date.now())); this.ask(Native.reset()); }
  /** Al terminar la sesión: a cero, parado y sin notificación. */
  clear() { if (!this.native) return this.save(STOPPED); this.ask(Native.hide()); }
  allow() { this.ask(Native.allow()); }

  private refresh() { if (this.native) this.ask(Native.get()); else this.paint(); }
  private ask(p: Promise<State>) { p.then((s) => this.take(s)).catch((e) => console.error('Cronómetro:', e)); }
  private take(s: State) {
    this.base = s.elapsed + (s.running && s.at ? Math.max(0, Date.now() - s.at) : 0); this.at = performance.now(); this.running.set(s.running); this.allowed.set(s.allowed); this.paint();
    // La primera vez que se pone en marcha se pide el permiso: antes no se entendería para qué es.
    if (s.running && !s.allowed && !localStorage.getItem(ASKED)) { localStorage.setItem(ASKED, '1'); this.allow(); }
  }

  private read(): Timer { try { const t = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return isTimer(t) ? t : STOPPED; } catch { return STOPPED; } }
  private save(t: Timer) { this.web = t; this.seen = null; localStorage.setItem(KEY, JSON.stringify(t)); this.paint(); }
  private fixed() { const t = correct(this.web, this.seen, Date.now()); if (t !== this.web) { this.web = t; localStorage.setItem(KEY, JSON.stringify(t)); } return t; }

  /** Lo que lleva ahora mismo, en milisegundos. */
  ms() { return this.native ? this.base + (this.running() ? performance.now() - this.at : 0) : elapsed(this.web, Date.now()); }
  private paint() {
    let ms: number;
    if (this.native) ms = this.ms();
    else { ms = elapsed(this.fixed(), Date.now()); this.seen = { elapsed: ms, wall: Date.now() }; this.running.set(this.web.running); }
    this.text.set(clock(ms)); this.started.set(ms > 0 || this.running());
    if (this.running()) this.ticking ??= setInterval(() => { if (!document.hidden) this.paint(); }, 200);
    else { clearInterval(this.ticking); this.ticking = undefined; }
  }
}
