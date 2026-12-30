import { Injectable, signal } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';

/** En el momento `at` iba por `position`, y desde entonces avanza a `speed`, que es 0 si está parada. En milisegundos. */
export interface Progress { position: number; at: number; speed: number; duration: number }
/** Sin `progress` no se sabe cuánto dura lo que suena, como en una radio. */
export interface Song { allowed: boolean; playing: boolean; title?: string; artist?: string; cover?: string; progress?: Progress }
interface NativeMusic {
  get(): Promise<Song>; toggle(): Promise<void>; next(): Promise<void>; previous(): Promise<void>; open(): Promise<void>; allow(): Promise<void>; details(): Promise<void>;
  addListener(event: 'change', f: (s: Song) => void): Promise<unknown>;
}
const Native = registerPlugin<NativeMusic>('Music');

/** Lo que suena en el móvil, sea de la aplicación que sea. Solo en la APK: un navegador no puede ver otras aplicaciones. */
@Injectable({ providedIn: 'root' })
export class Music {
  readonly available = Capacitor.isNativePlatform();
  /** Nulo hasta que Android contesta. */
  readonly song = signal<Song | null>(null);
  readonly problem = signal('');

  constructor() {
    if (!this.available) return;
    void Native.addListener('change', (s) => this.song.set(s)); this.refresh();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.refresh(); });
  }
  toggle() { this.ask(Native.toggle()); }
  next() { this.ask(Native.next()); }
  previous() { this.ask(Native.previous()); }
  /** Abre la aplicación que suena o, si no hay ninguna, Spotify. */
  open() { this.ask(Native.open()); }
  allow() { this.ask(Native.allow()); }
  details() { this.ask(Native.details()); }

  private refresh() { Native.get().then((s) => this.song.set(s)).catch((e: Error) => this.problem.set(e.message)); }
  private ask(p: Promise<void>) { this.problem.set(''); p.catch((e: Error) => this.problem.set(e.message)); }
}
