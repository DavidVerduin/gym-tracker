import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Clock } from './ui/clock';

@Component({
  selector: 'app-root', imports: [Clock], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock/><main><h1>Gym Tracker</h1><p>En construcción: por ahora solo está el cronómetro.</p></main>`,
  styles: `main{display:grid;gap:.6rem;padding:1.5rem 1rem;max-width:720px;margin:0 auto} p{color:var(--muted)}`,
})
export class App {}
