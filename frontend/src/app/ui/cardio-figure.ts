import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Cardio } from '@shared/src/cardio.js';

/** Cada tipo de cardio en líneas. Lo primero va apagado, de fondo; lo segundo, con el color de acento. */
const DRAWINGS: Record<Cardio, [string, string]> = {
  treadmill: ['M10 90h78M18 90v-6M80 90v-9', 'M10 80 86 71 86 77 10 86ZM80 71 86 26M86 26 70 29M86 26l3-9M44 16a7 7 0 1 0 .1 0M42 31 38 49 50 58 47 74M38 49 31 60 17 60M41 33 52 43 62 38M40 34 29 37 25 48'],
  outdoor: ['M4 84 30 40 46 62 64 30 96 84', 'M42 22a6 6 0 1 0 .1 0M41 35 36 50 47 58 45 74M36 50 28 60 16 60M40 37 51 45 60 41M39 38 29 39 25 48M6 84h88'],
  cycling: ['M4 86h92', 'M24 54a16 16 0 1 0 .1 0M76 54a16 16 0 1 0 .1 0M24 70 38 44 64 44 50 70ZM38 44 50 70M64 44 76 70M64 44 61 34 70 32M38 44 35 37M29 37h12'],
  bike: ['M16 86h68', 'M66 48a17 17 0 1 0 .1 0M66 82v4M30 86v-4L38 44M66 65 38 44M38 44 35 34M27 33h16M66 65 58 28M58 28h12M38 65h28M52 60v10'],
  elliptical: ['M10 86h80', 'M72 50a16 16 0 1 0 .1 0M18 78 72 66M26 76l-2-6M46 72l-2-7M54 82 40 22M40 22h-9M66 80 58 26M58 26h9M72 82v4M20 78v8'],
  rowing: ['M6 86h88', 'M10 76h66M76 62a12 12 0 1 0 .1 0M10 76v10M42 76v-6h-12v6M36 32a6 6 0 1 0 .1 0M35 45 35 66 56 58 62 70M36 48 54 52M54 46v12M54 52 76 66'],
  swimming: ['M4 84q8-8 16 0t16 0 16 0 16 0 16 0 12-2', 'M4 68q8-8 16 0t16 0 16 0 16 0 16 0 12-2M69 42a7 7 0 1 0 .1 0M14 58 52 50 62 28 84 38M52 50 44 58'],
  skating: ['M4 88h92', 'M28 20h24l3 24 24 8q6 2 6 10v6H28ZM28 32h12M28 20v48M38 74a6 6 0 1 0 .1 0M56 74a6 6 0 1 0 .1 0M74 74a6 6 0 1 0 .1 0'],
  other: ['M8 58h20l6-14 9 26 8-34 7 22h34', 'M50 24a30 30 0 1 0 .1 0M50 24v-9M42 14h16M50 54 62 42M75 30l5-5'],
};
/** El dibujo de un cardio, para cuando no hay foto. */
@Component({
  selector: 'cardio-figure', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg viewBox="-6 0 112 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path [attr.d]="drawings[kind()][0]"/><path class="on" [attr.d]="drawings[kind()][1]"/></svg>`,
  styles: `:host{display:block} svg{display:block;width:100%;height:100%} path{fill:none;stroke:var(--figure);stroke-width:4;stroke-linecap:round;stroke-linejoin:round} .on{stroke:var(--accent);stroke-width:3.5}`,
})
export class CardioFigure { readonly drawings = DRAWINGS; readonly kind = input.required<Cardio>(); }
