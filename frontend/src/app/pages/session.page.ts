import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Clock } from '../ui/clock';
import { MusicBar } from '../ui/music';
import { Nav } from '../ui/nav';
import { SyncBadge } from '../ui/sync-badge';

@Component({
  selector: 'page-session', imports: [Clock, MusicBar, Nav, SyncBadge], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock><span></span><sync-badge/></ui-clock><main><h1>Gym Tracker</h1><p>Aquí irá tu entrenamiento. Por ahora funcionan el cronómetro y la música.</p></main><ui-music/><ui-nav/>`,
  styles: `:host{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;height:100dvh} main{display:grid;align-content:start;gap:.6rem;padding:1.5rem 1rem;width:100%;max-width:720px;margin:0 auto;overflow-y:auto} p{color:var(--muted)}`,
})
export class SessionPage {}
