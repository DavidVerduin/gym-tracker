import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { randomId } from '@shared/client/engine.js';
import { clock as mmss, type Cardio } from '@shared/src/cardio.js';
import { at, feed, splits, summary, tracker, type Spot } from '@shared/src/route.js';
import type { Mark } from '../ui/route-map';
import { Data } from './data';
import { Routes } from './routes';
import { Stopwatch } from './stopwatch';
import { Toast } from './toast';
import { Training } from './training';

/** Cómo está la grabación en Android. `count`: cuántas líneas lleva. `open`: falso cuando ya se ha terminado y solo falta recogerla. `elapsed`: milisegundos de cronómetro al terminar. */
export interface State {
  id: string | null; kind: Cardio; open: boolean; recording: boolean; count: number; permission: 'granted' | 'approx' | 'denied' | 'prompt'; on: boolean;
  place: { lat: number; lon: number; acc: number } | null; free: boolean; brand: string; elapsed: number; line?: string; lines?: string;
}
interface NativeRoute {
  get(): Promise<State>; read(o: { from: number }): Promise<State>; allow(): Promise<State>; watch(o: { on: boolean }): Promise<State>; start(o: { id: string; kind: string }): Promise<State>; finish(): Promise<State>; clear(o: { id: string }): Promise<State>;
  settings(): Promise<void>; battery(): Promise<void>; addListener(event: 'change', f: (s: State) => void): Promise<unknown>;
}
const Native = registerPlugin<NativeRoute>('Route'), BATTERY = 'gym.ruta.bateria', TOLD = 5000;
/** Marcas que cortan lo que se hace con la pantalla apagada para ahorrar batería, según dontkillmyapp.com. */
const STRICT = /xiaomi|redmi|poco|huawei|honor|oppo|vivo|oneplus|realme|samsung|meizu|tecno|infinix/;

/**
 * La ruta que se está grabando. La graba Android, también con la pantalla apagada; aquí se hacen las cuentas con los mismos puntos y se apunta al terminar.
 * Con la pantalla apagada no se hace nada: al volver se lee lo que falte.
 */
@Injectable({ providedIn: 'root' })
export class Run {
  private readonly data = inject(Data); private readonly t = inject(Training); private readonly clock = inject(Stopwatch); private readonly routes = inject(Routes); private readonly toast = inject(Toast);
  /** Un navegador no puede grabar con la pantalla apagada: solo la aplicación de Android. */
  readonly can = Capacitor.isPluginAvailable('Route');
  readonly state = signal<State | null>(null); readonly open = computed(() => !!this.state()?.open);
  /** El ejercicio de la sesión al que pertenece. */
  readonly item = computed(() => (this.open() ? this.state()!.id!.split('/')[0] : null));
  /** La que ya se ha terminado y falta por recoger. Si no se puede, se vuelve a intentar al volver a la aplicación, no con cada aviso de Android. */
  private readonly left = computed(() => { const s = this.state(); return s?.id && !s.open ? s.id : null; });
  private to = tracker('outdoor'); private of = ''; private have = 0; private reading = false; private taking = false; private now: Promise<{ set: string; route: boolean } | null> | null = null; /** La que se ha terminado aquí mismo: ya la recoge «Terminar». */ private tried: string | null = null;
  readonly dist = signal(0); readonly up = signal(0); readonly down = signal(0); readonly spots = signal<Spot[]>([]);
  /** Cada kilómetro hecho, en su sitio. */
  readonly marks = signal<Mark[]>([]);
  /** El kilómetro que se acaba de hacer, unos segundos. */
  readonly told = signal<{ n: number; text: string } | null>(null); private hush: ReturnType<typeof setTimeout> | undefined;
  readonly here = computed(() => this.state()?.place ?? (this.open() ? this.spots().at(-1) ?? null : null));
  private readonly secs = computed(() => { this.clock.text(); return this.clock.ms() / 1000; });
  /** En metros por hora: la de ahora mismo y la media. */
  readonly speed = computed(() => { this.state(); const t = this.secs(); return this.clock.running() ? this.to.speed(t) * 3600 : 0; });
  readonly mean = computed(() => { this.dist(); return this.to.mean(this.secs()) * 3600; });
  private readonly quiet = signal(!!localStorage.getItem(BATTERY)); readonly battery = computed(() => { const s = this.state(); return !!s && !s.free && STRICT.test(s.brand) && !this.quiet(); });

  constructor() {
    if (!this.can) return;
    void Native.addListener('change', (s) => this.take(s)); const see = () => { if (!document.hidden) void this.ask(Native.get()).then(() => { if (this.left() && this.data.ready()) void this.collect(); }); }; see(); document.addEventListener('visibilitychange', see);
    // Una ruta terminada que no llegó a apuntarse, porque la aplicación se cerró justo entonces.
    effect(() => { const id = this.left(); if (id && id !== this.tried && this.data.ready()) untracked(() => void this.collect()); });
  }
  private ask(p: Promise<State>) { return p.then((s) => { this.take(s); return s; }).catch((e: Error) => { console.error('Ruta:', e); return null; }); }

  private take(s: State) {
    if (document.hidden) return; const id = s.id ?? '';
    if (id !== this.of) { this.of = id; this.to = tracker(s.kind); this.have = 0; this.told.set(null); }
    if (s.line && s.count === this.have + 1) this.add([s.line], true); else if (id && s.open && s.count !== this.have) void this.fill();
    this.state.set(s); this.paint();
  }
  private add(lines: string[], live = false) { const before = Math.floor(this.to.dist / 1000); for (const l of lines) feed(this.to, l); this.have += lines.length; const n = Math.floor(this.to.dist / 1000); if (n > before) this.mark(n, live); }
  /** Lee lo que falta: al abrir, al volver a la aplicación o si se ha perdido un aviso. */
  private async fill() {
    if (this.reading) return; this.reading = true; const of = this.of, from = this.have;
    try { const s = await Native.read({ from }); if (of === this.of && s.id === of) { this.add((s.lines ?? '').split('\n').filter(Boolean)); this.paint(); } } catch (e) { console.error('Ruta:', e); } finally { this.reading = false; }
  }
  private paint() { this.dist.set(this.to.dist); this.up.set(this.to.up); this.down.set(this.to.down); if (this.spots().length !== this.to.spots.length || this.spots()[0]?.t !== this.to.spots[0]?.t) this.spots.set([...this.to.spots]); if (!this.to.spots.length) this.marks.set([]); }
  private mark(n: number, live: boolean) {
    const spots = [...this.to.spots], r = { source: 'none' as const, secs: spots.at(-1)!.t, spots };
    this.marks.set(Array.from({ length: n }, (_, k) => { const { lat, lon } = at(r, (k + 1) * 1000); return { lat, lon, text: String(k + 1) }; }));
    if (!live) return; this.told.set({ n, text: mmss(splits(r)[n - 1].secs) }); clearTimeout(this.hush); this.hush = setTimeout(() => this.told.set(null), TOLD);
  }

  /** Busca los satélites antes de salir, solo mientras se mira la pantalla de correr. */
  watch(on: boolean) { if (this.can) void this.ask(Native.watch({ on })); }
  allow() { return this.ask(Native.allow()); }
  settings() { void Native.settings().catch(() => {}); }
  /** `open`: si se va a los ajustes; si no, solo se quita el aviso. */
  saver(open: boolean) { if (open) void Native.battery().catch(() => {}); else { localStorage.setItem(BATTERY, '1'); this.quiet.set(true); } }

  /** Empieza a grabar en un ejercicio de la sesión. La primera vez pide el permiso. */
  async start(item: string, kind: string) {
    let s = this.state(); if (s?.permission !== 'granted') s = await this.allow(); if (s?.permission !== 'granted') return false;
    // Si queda una sin recoger, antes se guarda: empezar otra la borraría.
    if (this.left()) await this.collect();
    // La vuelta ya tiene identificador: si la aplicación se cierra al terminar, no se apunta dos veces.
    return !!(await this.ask(Native.start({ id: `${item}/${randomId()}`, kind })));
  }
  /** Termina, guarda la ruta y la apunta. Devuelve la vuelta a la que pertenece. */
  async finish() { this.taking = true; this.tried = this.state()?.id ?? null; try { await Native.finish(); } catch (e) { console.error('Ruta:', e); } finally { this.taking = false; } return this.collect(); }
  /** Recoge la que se ha terminado. Si ya se está en ello, espera a que acabe. */
  private collect() { return this.taking ? null : (this.now ??= this.gather().finally(() => { this.now = null; })); }
  private async gather(): Promise<{ set: string; route: boolean } | null> {
    try {
      const s = await Native.read({ from: 0 }); if (!s.id || s.open) return null; const [item, set] = s.id.split('/');
      const to = tracker(s.kind); for (const l of (s.lines ?? '').split('\n')) feed(to, l); const r = to.finish(s.elapsed / 1000), sum = summary(r), route = sum.dist > 0;
      if (!route && sum.secs < 10) { await this.clear(s.id); this.toast.show('No se había grabado nada'); return null; }
      if (route) await this.routes.save(set, r);
      if (!(await this.t.logRoute(item, set, s.kind, sum))) return null;
      await this.clear(s.id); if (!route) this.toast.show('El GPS no ha dado ningún punto: se ha apuntado solo el tiempo', true);
      return { set, route };
    } catch (e) { console.error('Ruta:', e); this.toast.show('No se ha podido guardar la ruta. Sigue en el móvil: abre otra vez la aplicación', true); return null; }
  }
  private clear(id: string) { return this.ask(Native.clear({ id })); }
}
