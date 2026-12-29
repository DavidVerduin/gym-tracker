import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BODY } from './body-shapes';

/** Lado del cuerpo y zona donde mejor se ve cada músculo: x, y y ancho del recuadro. */
const VIEW: Record<string, ['front' | 'back', number, number, number]> = {
  chest: ['front', 500, 480, 640], abdominals: ['front', 500, 790, 820], biceps: ['front', 270, 590, 520], shoulders: ['front', 290, 440, 540], neck: ['front', 500, 300, 480], adductors: ['front', 500, 1090, 640], quadriceps: ['front', 500, 1200, 800],
  triceps: ['back', 250, 640, 560], forearms: ['front', 160, 830, 560], traps: ['back', 500, 380, 640], 'middle-back': ['back', 500, 540, 620], lats: ['back', 500, 570, 760], 'lower-back': ['back', 500, 870, 680], glutes: ['back', 500, 1130, 680], abductors: ['back', 500, 1090, 680], hamstrings: ['back', 500, 1440, 800], calves: ['back', 500, 1880, 820],
};
/** El cuerpo de delante o de detrás con los músculos pintados según `level`: 0 nada, 1 secundario, 2 principal. Con `focus`, solo la zona de ese músculo. */
@Component({
  selector: 'body-figure', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<svg [attr.viewBox]="box()" [attr.preserveAspectRatio]="focus() ? 'xMidYMid slice' : 'xMidYMid meet'" aria-hidden="true">@for (p of parts(); track p.m) { <path [attr.d]="p.d" [attr.data-m]="p.m || null" [class]="'l' + p.level"/> }</svg>`,
  styles: `:host{display:block} svg{display:block;width:100%;height:100%} path{fill:var(--figure)} .l1{fill:color-mix(in srgb,var(--accent) 55%,var(--figure))} .l2{fill:var(--accent)}`,
})
export class BodyFigure {
  readonly side = input<'front' | 'back'>('front'); readonly focus = input(''); readonly level = input<Record<string, number>>({});
  readonly box = computed(() => { const v = VIEW[this.focus()]; return v ? `${v[1] - v[3] / 2} ${v[2] - v[3] / 2} ${v[3]} ${v[3]}` : '0 -10 1000 2230'; });
  readonly parts = computed(() => Object.entries(BODY[VIEW[this.focus()]?.[0] ?? this.side()]).map(([m, d]) => ({ m, d, level: this.level()[m] ?? 0 })));
}
