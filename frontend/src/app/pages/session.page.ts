import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Clock } from '../ui/clock';
import { MusicBar } from '../ui/music';
import { SyncBadge } from '../ui/sync-badge';

@Component({
  selector: 'page-session', imports: [Clock, MusicBar, RouterLink, SyncBadge], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ui-clock><span></span><sync-badge/></ui-clock><main><h1>Gym Tracker</h1><p>En construcción: por ahora solo están el cronómetro, la música, la cuenta y los ejercicios.</p><a class="btn" routerLink="/ejercicios">Ver los ejercicios</a></main><ui-music/>`,
  styles: `:host{display:grid;grid-template-rows:auto minmax(0,1fr) auto;height:100dvh} main{display:grid;align-content:start;gap:.6rem;padding:1.5rem 1rem;width:100%;max-width:720px;margin:0 auto;overflow-y:auto} p{color:var(--muted)}`,
})
export class SessionPage {}
