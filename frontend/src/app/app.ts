import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet, type Routes } from '@angular/router';
import { Awake } from './core/awake';
import { Data } from './core/data';
import { Look } from './core/look';
import { Release } from './core/release';
import { Toast } from './core/toast';
import { AccountPage } from './pages/account.page';
import { DonePage } from './pages/done.page';
import { ExercisePage } from './pages/exercise.page';
import { ExercisesPage } from './pages/exercises.page';
import { PlanPage } from './pages/plan.page';
import { PreparePage } from './pages/prepare.page';
import { ProgramPage } from './pages/program.page';
import { ProgressPage } from './pages/progress.page';
import { QualityPage } from './pages/quality.page';
import { SessionPage } from './pages/session.page';
import { SettingsPage } from './pages/settings.page';
import { Toasts } from './ui/toasts';

export const routes: Routes = [
  { path: '', component: SessionPage, title: 'Gym Tracker' },
  { path: 'hecha/:id', component: DonePage, title: 'Resumen · Gym Tracker' },
  { path: 'preparar', component: PlanPage, title: 'Preparar · Gym Tracker' },
  { path: 'preparar/:id', component: PreparePage, title: 'Preparar sesión · Gym Tracker' },
  { path: 'grupo/:id', component: ProgramPage, title: 'Grupo · Gym Tracker' },
  { path: 'progreso', component: ProgressPage, title: 'Progreso · Gym Tracker' },
  { path: 'progreso/:id', component: ExercisePage, title: 'Progreso · Gym Tracker' },
  { path: 'analisis', component: QualityPage, title: 'Análisis · Gym Tracker' },
  { path: 'ajustes', component: SettingsPage, title: 'Ajustes · Gym Tracker' },
  { path: 'cuenta', component: AccountPage, title: 'Cuenta · Gym Tracker' },
  { path: 'ejercicios', component: ExercisesPage, title: 'Ejercicios · Gym Tracker' },
  { path: '**', redirectTo: '' },
];

@Component({ selector: 'app-root', imports: [RouterOutlet, Toasts], changeDetection: ChangeDetectionStrategy.OnPush, template: `<router-outlet/><ui-toasts/>` })
export class App {
  constructor() {
    inject(Look); inject(Awake); inject(Release); const toast = inject(Toast); inject(Data).open().catch((e) => { console.error('Datos:', e); toast.show('Este navegador no deja guardar datos: lo que apuntes se perderá', true); });
    // «Atrás» de Android: si hay una ventana abierta, cierra esa. Cierto si ya está atendido.
    Object.assign(window, { gymBack: () => { const d = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1); if (d?.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return !!d; } });
  }
}
