import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-root', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<main><img src="favicon.svg" alt="" width="96" height="96"><h1>Gym Tracker</h1><p>Cronómetro, ejercicios y música en una sola pantalla.</p></main>`,
  styles: `main{min-height:100dvh;display:grid;gap:.8rem;place-content:center;justify-items:center;text-align:center;padding:2rem} p{color:var(--muted)}`,
})
export class App {}
