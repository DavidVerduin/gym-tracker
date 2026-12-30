import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { isCardio, isSteady } from '@shared/src/cardio.js';
import { setsText } from '@shared/src/load.js';
import { counted, type View } from '../core/training';
import { ExercisePill } from './exercise-pill';
import { Icon } from './icon';

/** Un ejercicio de la sesión. El borde se llena con cada serie; con todas, cambia de color y sale una marca. */
@Component({
  selector: 'session-card', imports: [ExercisePill, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<button type="button" class="open" aria-haspopup="dialog" (click)="open.emit()"><exercise-pill [x]="c().x">{{ count() }}<br>{{ planning() ? sets() : c().next }}</exercise-pill></button>
    @if (!planning()) { <svg aria-hidden="true"><rect pathLength="100" [attr.stroke-dasharray]="dash(c().rows.length)"/>@if (c().done) { <rect pathLength="100" class="on" [class.full]="c().full" [attr.stroke-dasharray]="dash(c().done)"/> }</svg> }
    @if (moving()) { <span class="move"><button type="button" [attr.aria-label]="'Subir ' + c().x.name" [disabled]="first()" (click)="move.emit(-1)"><ui-icon name="up"/></button><button type="button" [attr.aria-label]="'Bajar ' + c().x.name" [disabled]="last()" (click)="move.emit(1)"><ui-icon name="down"/></button></span> }
    @else if (planning()) {}
    @else if (c().full) { <span class="go full" role="img" [attr.aria-label]="c().x.name + ' completo'"><ui-icon name="check"/></span> }
    @else { <button type="button" class="go" [attr.aria-label]="plus() + c().x.name" (click)="c().ready ? one.emit() : open.emit()">+1</button> }`,
  styles: `:host{position:relative;display:block;border-radius:20px;color:var(--on-dark)} .open{display:block;width:100%;padding:0;border:0;border-radius:20px;background:none} svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-width:4;pointer-events:none} rect{x:2px;y:2px;width:calc(100% - 4px);height:calc(100% - 4px);rx:18px;stroke:var(--dark-figure)} .on{stroke:var(--glow)} .on.full{stroke:var(--done)}
    .go{position:absolute;right:12px;top:calc(50% - 29px);display:grid;place-items:center;width:58px;height:58px;padding:0;border:0;border-radius:50%;background:var(--glow);color:var(--dark);font:800 1.3125rem var(--display);box-shadow:0 0 0 5px color-mix(in srgb,var(--dark) 55%,transparent)} .go.full{background:var(--done);pointer-events:none}
    .move{position:absolute;right:10px;top:calc(50% - 26px);display:flex;gap:6px} .move button{display:grid;place-items:center;width:48px;height:52px;padding:0;border:0;border-radius:12px;background:var(--dark-raised)} .move [disabled]{color:var(--dark-figure)}`,
})
export class SessionCard {
  readonly c = input.required<View>(); readonly moving = input(false); /** En una sesión preparada no hay nada que apuntar: enseña lo previsto. */ readonly planning = input(false); readonly sets = computed(() => setsText(this.c().rows, this.c().x.measure)); readonly first = input(false); readonly last = input(false); readonly one = output(); readonly open = output(); readonly move = output<number>();
  readonly count = computed(() => counted(this.c(), this.planning())); readonly plus = computed(() => { const { x, rows } = this.c(); return !isCardio(x.measure) ? '+1 serie de ' : isSteady(rows) ? '+1: apuntar ' : '+1 vuelta de '; });
  private readonly n = computed(() => this.c().rows.length);
  /** Un tramo por serie, con un hueco entre ellos. Se pintan los `k` primeros. */
  dash(k: number) { const gap = this.n() > 1 ? 2.2 : 0; return `${Array(k).fill(`${100 / this.n() - gap} ${gap}`).join(' ')} 0 200`; }
}
