import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { Music } from '../core/music';
import { Icon } from './icon';

/** La música, fija abajo: enseña lo que suena, por dónde va, y lo maneja. Sin permiso explica cómo darlo y deja abrir Spotify. */
@Component({
  selector: 'ui-music', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (m.song(); as s) { <section aria-label="Música" [class.going]="gone() !== null">@if (gone() !== null) { <i role="progressbar" aria-label="Avance de la canción" [attr.aria-valuenow]="round(gone()!)" [style.width.%]="gone()"></i> }
    @if (s.title || s.playing) {
      <button type="button" class="cover" (click)="m.open()" aria-label="Abrir la aplicación de música">@if (s.cover) { <img [src]="s.cover" alt=""> } @else { <ui-icon name="music"/> }</button>
      <p>{{ s.title || 'Sin título' }}<small>{{ s.artist || 'Lo que suena en el móvil' }}</small></p>
      <button type="button" aria-label="Canción anterior" (click)="m.previous()"><ui-icon name="previous"/></button>
      <button type="button" class="play" [attr.aria-label]="s.playing ? 'Pausar música' : 'Reproducir música'" (click)="m.toggle()"><ui-icon [name]="s.playing ? 'pause' : 'play'"/></button>
      <button type="button" aria-label="Canción siguiente" (click)="m.next()"><ui-icon name="next"/></button>
    } @else {
      <span class="cover"><ui-icon name="music"/></span>
      <p class="wrap">{{ s.allowed ? 'No suena nada' : 'Maneja aquí tu música' }}@if (!s.allowed) { <button type="button" class="how" (click)="sheet.showModal()">Cómo se activa</button> }</p>
      <button type="button" class="open" (click)="m.open()">Abrir Spotify</button>
    }
    @if (m.problem()) { <p class="problem" role="alert">{{ m.problem() }}</p> }
  </section> }
  <dialog #sheet aria-labelledby="guide-title"><h2 id="guide-title">Manejar la música desde aquí</h2>
    <p>Android lo llama «acceso a las notificaciones». La app solo lo usa para saber qué suena: no lee ni guarda tus notificaciones.</p>
    <ol><li>Toca «Dar permiso» y activa Gym Tracker.<button type="button" class="go" (click)="m.allow()">Dar permiso</button></li>
      <li>Si Android dice que es un <b>ajuste restringido</b>, abre la información de la app y elige «Permitir ajustes restringidos»: está en los tres puntos de arriba o, en algunos móviles, al final de esa pantalla. Después repite el paso 1.<button type="button" (click)="m.details()">Información de la app</button></li></ol>
    <button type="button" class="close" (click)="sheet.close()">{{ done() ? 'Listo, ya está activado' : 'Ahora no' }}</button></dialog>`,
  styles: `section{position:relative;isolation:isolate;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:9px 12px calc(9px + var(--bottom)) 16px;background:var(--dark);color:var(--on-dark)}
    /* Lo que ya ha sonado, opaco; la línea de su borde marca por dónde va. */
    .going{background:var(--dark-veil)} i{position:absolute;inset:0 auto 0 0;z-index:-1;background:var(--dark);border-right:2px solid var(--glow)}
    button{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:0;border-radius:14px;background:none;font-weight:700} .play{background:var(--dark-raised);min-width:48px;min-height:48px}
    .cover{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:10px;background:var(--dark-raised);overflow:hidden;padding:0;flex:none} img{width:100%;height:100%;object-fit:cover}
    section>p{flex:1 1 6rem;min-width:0;line-height:1.2;padding-left:6px;font-weight:600;font-size:.9375rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} small{display:block;color:var(--on-dark-muted);font-size:.8125rem;font-weight:500;overflow:hidden;text-overflow:ellipsis}
    section>p.wrap{white-space:normal} .how{display:flex;justify-content:start;text-decoration:underline;text-underline-offset:3px;font-weight:600;font-size:.875rem;color:var(--on-dark-muted)} .open{background:var(--dark-raised);padding:0 14px} section>p.problem{flex:1 1 100%;white-space:normal;color:var(--on-dark-bad)}
    h2{margin-bottom:8px} ol{display:grid;gap:18px;padding-left:1.3rem;margin:16px 0 20px} li button,.close{display:flex;width:100%;min-height:52px;margin-top:10px;padding:8px 12px;background:var(--raised)} li .go{background:var(--accent);color:var(--accent-ink)} dialog p{color:var(--muted)}`,
})
export class MusicBar {
  readonly m = inject(Music); readonly done = computed(() => !!this.m.song()?.allowed); readonly round = Math.round; private readonly now = signal(Date.now());
  /** Cuánto ha sonado ya de la canción, de 0 a 100. Nulo si no se sabe cuánto dura. */
  readonly gone = computed(() => { const p = this.m.song()?.progress; return p ? Math.min(100, Math.max(0, (100 * (p.position + Math.max(0, this.now() - p.at) * p.speed)) / p.duration)) : null; });
  constructor() {
    // Una vez por segundo basta para una línea que cruza la pantalla en minutos, y no gasta batería.
    effect((clean) => { const p = this.m.song()?.progress; this.now.set(Date.now()); if (p?.speed) { const t = setInterval(() => this.now.set(Date.now()), 1000); clean(() => clearInterval(t)); } });
  }
}
