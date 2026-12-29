import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Clock } from './ui/clock';
import { MusicBar } from './ui/music';

@Component({
  selector: 'app-root', imports: [Clock, MusicBar], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock/><main><h1>Gym Tracker</h1><p>En construcción: por ahora solo está el cronómetro y la música.</p></main><ui-music/>`,
  styles: `:host{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100dvh} main{display:grid;align-content:start;gap:.6rem;padding:1.5rem 1rem;width:100%;max-width:720px;margin:0 auto;overflow-y:auto} p{color:var(--muted)}`,
})
export class App {}
