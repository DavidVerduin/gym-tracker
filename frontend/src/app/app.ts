import { afterNextRender, ChangeDetectionStrategy, Component, effect, inject, Injector } from '@angular/core';
import { RouterOutlet, type Routes } from '@angular/router';
import { Awake } from './core/awake';
import { Data } from './core/data';
import { Links } from './core/links';
import { Look } from './core/look';
import { Release } from './core/release';
import { Toast } from './core/toast';
import { AccountPage } from './pages/account.page';
import { CardioEntryPage } from './pages/cardio-entry.page';
import { CardioPage } from './pages/cardio.page';
import { DonePage } from './pages/done.page';
import { ExercisePage } from './pages/exercise.page';
import { ExercisesPage } from './pages/exercises.page';
import { OtherDayPage } from './pages/other-day.page';
import { PastPage } from './pages/past.page';
import { PlanPage } from './pages/plan.page';
import { PreparePage } from './pages/prepare.page';
import { ProgramPage } from './pages/program.page';
import { ProgressPage } from './pages/progress.page';
import { SessionPage } from './pages/session.page';
import { SessionsPage } from './pages/sessions.page';
import { SettingsPage } from './pages/settings.page';
import { Toasts } from './ui/toasts';
import { Tour } from './ui/tour';

/** Con `loadComponent`, las que se usan poco: van aparte y solo se cargan al entrar. */
export const routes: Routes = [
  { path: '', component: SessionPage, title: 'Ogagym' },
  { path: 'hecha/:id', component: DonePage, title: 'Resumen · Ogagym' },
  { path: 'otro-dia', component: OtherDayPage, title: 'Apuntar otro día · Ogagym' },
  { path: 'cardio', component: CardioPage, title: 'Apuntar cardio · Ogagym' },
  { path: 'cardio/:id', component: CardioEntryPage, title: 'Apuntar cardio · Ogagym' },
  { path: 'sesiones', component: SessionsPage, title: 'Sesiones hechas · Ogagym' },
  { path: 'sesion/:id', component: PastPage, title: 'Apuntar sesión · Ogagym' },
  { path: 'preparar', component: PlanPage, title: 'Preparar · Ogagym' },
  { path: 'preparar/:id', component: PreparePage, title: 'Preparar sesión · Ogagym' },
  { path: 'grupo/:id', component: ProgramPage, title: 'Grupo · Ogagym' },
  { path: 'progreso', component: ProgressPage, title: 'Progreso · Ogagym' },
  { path: 'progreso/:id', component: ExercisePage, title: 'Progreso · Ogagym' },
  { path: 'analisis', loadComponent: () => import('./pages/quality.page').then((m) => m.QualityPage), title: 'Análisis · Ogagym' },
  { path: 'ajustes', component: SettingsPage, title: 'Ajustes · Ogagym' },
  { path: 'cuenta', component: AccountPage, title: 'Cuenta · Ogagym' },
  { path: 'cuentas', loadComponent: () => import('./pages/people.page').then((m) => m.PeoplePage), title: 'Cuentas de la casa · Ogagym' },
  { path: 'invitacion', loadComponent: () => import('./pages/invite.page').then((m) => m.InvitePage), title: 'Invitación · Ogagym' },
  { path: 'ejercicios', component: ExercisesPage, title: 'Ejercicios · Ogagym' },
  { path: 'mapas', loadComponent: () => import('./pages/maps.page').then((m) => m.MapsPage), title: 'Mapas · Ogagym' },
  { path: 'ruta/:id', loadComponent: () => import('./pages/route.page').then((m) => m.RoutePage), title: 'Ruta · Ogagym' },
  { path: '**', redirectTo: '' },
];

// El tutorial llega después de lo demás. Si no llega, como al cambiar de página muy deprisa, no pasa nada: saldrá otro día.
@Component({ selector: 'app-root', imports: [RouterOutlet, Toasts, Tour], changeDetection: ChangeDetectionStrategy.OnPush, template: `<router-outlet/><ui-toasts/>@defer (when ready()) { <ui-tour/> } @error { }` })
export class App {
  readonly ready = inject(Data).ready;
  constructor() {
    inject(Look); inject(Awake); inject(Release); inject(Links); const toast = inject(Toast); inject(Data).open().catch((e) => { console.error('Datos:', e); toast.show('Este navegador no deja guardar datos: lo que apuntes se perderá', true); });
    // La animación de inicio (`public/inicio.js`) se aparta cuando ya hay algo que enseñar. Aquí nada la espera a ella.
    const { ready } = this, injector = inject(Injector); effect(() => { if (ready()) setTimeout(() => void import('./core/route-care').then((m) => injector.get(m.RouteCare)).catch(() => {}), 4000); }); effect(() => { if (ready()) afterNextRender(() => dispatchEvent(new Event('gym:lista')), { injector }); });
    // «Atrás» de Android: si hay una ventana abierta, cierra esa. Cierto si ya está atendido.
    Object.assign(window, { gymBack: () => { const d = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1); if (d?.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return !!d; } });
  }
}
