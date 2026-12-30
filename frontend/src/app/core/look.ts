import { computed, DOCUMENT, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';
import { AUTO, themeOf } from '@shared/src/themes.js';
import { Prefs } from './prefs';
import { Screen } from './screen';

const KEY = 'gym.tema';
/** Aplica los colores. El tema viaja con los ajustes, pero se recuerda también aquí para no cambiar de color al abrir. */
@Injectable({ providedIn: 'root' })
export class Look {
  private readonly prefs = inject(Prefs); private readonly root = inject(DOCUMENT).documentElement;
  private readonly system = matchMedia('(prefers-color-scheme: dark)'); private readonly dark = signal(this.system.matches);
  readonly choice = signal(localStorage.getItem(KEY) ?? AUTO); readonly theme = computed(() => themeOf(this.choice(), this.dark()));
  /** Si lo de abajo del todo va en negro. */
  readonly black = signal(false);

  constructor() {
    this.system.addEventListener('change', (e) => this.dark.set(e.matches));
    effect(() => { const t = this.prefs.all().theme; if (t) untracked(() => this.keep(t)); }); // elegido aquí o en otro dispositivo
    effect(() => {
      const t = this.theme();
      for (const [k, v] of Object.entries(t.vars)) this.root.style.setProperty(`--${k}`, v);
      this.root.style.setProperty('--art', `url(/fondo/${t.id}.webp)`);
      this.root.style.colorScheme = t.dark ? 'dark' : 'light'; this.root.classList.toggle('dark', t.dark); this.root.dataset['theme'] = t.id;
    });
    effect(() => {
      const t = this.theme(), top = t.art[2], style = (white: boolean) => (white ? SystemBarsStyle.Dark : SystemBarsStyle.Light);
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', top);
      if (!Capacitor.isNativePlatform()) return;
      for (const [bar, white] of [[SystemBarType.StatusBar, t.dark], [SystemBarType.NavigationBar, t.dark || this.black()]] as const) SystemBars.setStyle({ bar, style: style(white) }).catch(() => {});
      // Con un WebView antiguo la interfaz no llega hasta las barras: detrás tiene que haber el mismo color.
      Screen.paint({ top, bottom: this.black() ? 'black' : t.vars.surface }).catch(() => {});
    });
  }
  private keep(id: string) { this.choice.set(id); localStorage.setItem(KEY, id); }
  set(id: string) { this.keep(id); return this.prefs.set({ theme: id }); }
}
