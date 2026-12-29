import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Nav } from '../ui/nav';

/** Cómo va lo entrenado. */
@Component({ selector: 'page-progress', imports: [Nav], changeDetection: ChangeDetectionStrategy.OnPush, template: `<header class="bar"><h1>Progreso</h1></header><main class="page"><p class="muted">Todavía no hay nada que enseñar. Aquí saldrá lo que vayas entrenando.</p></main><ui-nav/>` })
export class ProgressPage {}
