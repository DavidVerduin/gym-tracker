import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { recent, type Session } from '@shared/src/training.js';
import { ago } from '@shared/src/when.js';
import { Training } from '../core/training';
import { Icon } from './icon';
import { NewVersion } from './new-version';

/** Sin sesión en marcha: empezar una, repitiendo alguna de las últimas o desde cero. */
@Component({
  selector: 'ui-start', imports: [Icon, NewVersion], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<new-version/><h1>¿Qué toca hoy?</h1>
    @if (again().length) { <section aria-labelledby="again"><h2 id="again">Repetir</h2>@for (s of again(); track s.id) { <button type="button" class="panel row" (click)="t.repeat(s)"><ui-icon name="play"/><span><b>{{ s.name }}</b><small>{{ about(s) }}</small></span><ui-icon name="go"/></button> }</section> }
    @else { <p class="muted">Empieza una sesión y añade los ejercicios que vayas a hacer. La próxima vez podrás repetirla con un toque.</p> }
    <button type="button" class="btn" [class.primary]="!again().length" (click)="t.start()"><ui-icon name="plus"/>Empezar una sesión vacía</button>`,
  styles: `:host{display:grid;gap:16px} section{display:grid;gap:10px} .panel{width:100%;border:0;text-align:left;padding:14px 18px} .btn{min-height:56px}`,
})
export class Start {
  readonly t = inject(Training); readonly again = computed(() => recent(this.t.sessions(), 4));
  about(s: Session) { const l = this.t.cardsOf(s.id).filter((c) => c.done), n = l.length; return `${ago(s.start, Date.now())} · ${n === 1 ? '1 ejercicio' : `${n} ejercicios`}: ${l.slice(0, 3).map((c) => c.x.name).join(', ')}${n > 3 ? '…' : ''}`; }
}
