import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet, type Routes } from '@angular/router';
import { Data } from './core/data';
import { Toast } from './core/toast';
import { AccountPage } from './pages/account.page';
import { ExercisesPage } from './pages/exercises.page';
import { SessionPage } from './pages/session.page';
import { Toasts } from './ui/toasts';

export const routes: Routes = [
  { path: '', component: SessionPage, title: 'Gym Tracker' },
  { path: 'cuenta', component: AccountPage, title: 'Cuenta · Gym Tracker' },
  { path: 'ejercicios', component: ExercisesPage, title: 'Ejercicios · Gym Tracker' },
  { path: '**', redirectTo: '' },
];

@Component({ selector: 'app-root', imports: [RouterOutlet, Toasts], changeDetection: ChangeDetectionStrategy.OnPush, template: `<router-outlet/><ui-toasts/>` })
export class App {
  constructor() { const toast = inject(Toast); inject(Data).open().catch((e) => { console.error('Datos:', e); toast.show('Este navegador no deja guardar datos: lo que apuntes se perderá', true); }); }
}
