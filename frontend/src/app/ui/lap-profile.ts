import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { decodeLegs, lapsText, solve, type Cardio } from '@shared/src/cardio.js';
import type { Row } from '@shared/src/plan.js';

/** El perfil de unos intervalos: cada barra es un tramo, más ancha cuanto más dura y más alta cuanto más fuerte. Lo hecho va en verde. */
@Component({
  selector: 'lap-profile', changeDetection: ChangeDetectionStrategy.OnPush, host: { role: 'img', '[attr.aria-label]': "'Dibujo de los intervalos: ' + text()" },
  template: `@for (b of bars(); track $index) { <i [class.on]="b.done" [class.gap]="b.first" [style.flex-grow]="b.wide" [style.height.%]="b.tall"></i> }`,
  styles: `:host{display:flex;align-items:flex-end;gap:1px;flex:none;height:56px} i{flex:1 1 0;min-width:2px;border-radius:4px 4px 0 0;background:var(--accent)} .on{background:var(--ok)} .gap{margin-left:3px} @media(max-height:720px){:host{height:32px}}`,
})
export class LapProfile {
  readonly rows = input.required<Row[]>(); readonly kind = input.required<Cardio>(); readonly text = computed(() => lapsText(this.rows().map((r) => r.legs), this.kind()));
  readonly bars = computed(() => {
    const laps = this.rows().map((r) => ({ done: !!r.id, legs: decodeLegs(r.legs).map(solve) })), all = laps.flatMap((l) => l.legs), known = all.flatMap((l) => (l.secs ? [l.secs] : [])), usual = known.length ? known.reduce((a, n) => a + n, 0) / known.length : 1;
    // Lo que cambia de un tramo a otro es lo que da la altura: la velocidad o, si es siempre la misma, la cuesta o el nivel.
    const by = (['speed', 'incline', 'level'] as const).find((f) => new Set(all.map((l) => Math.round(l[f] ?? 0))).size > 1) ?? 'speed', v = all.map((l) => l[by] ?? 0), low = Math.min(...v), top = Math.max(...v);
    return laps.flatMap(({ done, legs }, i) => legs.map((l, j) => ({ done, first: i > 0 && !j, wide: l.secs ?? usual, tall: top > low ? 35 + (65 * ((l[by] ?? 0) - low)) / (top - low) : 65 })));
  });
}
