import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { appLink, cleanCode } from '@shared/src/account.js';
import { APK_URL } from '@shared/src/version.js';
import { Account } from '../core/account';
import { Toast } from '../core/toast';
import { Back } from '../ui/back';
import { EnterForm, type Mode } from '../ui/enter-form';
import { Icon } from '../ui/icon';

/** A donde lleva el enlace de una invitación: comprueba que vale y deja crear la cuenta, o poner otra contraseña si era para eso. */
@Component({
  selector: 'page-invite', imports: [FormsModule, RouterLink, Back, EnterForm, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/"/><h1>{{ found()?.mode === 'reset' ? 'Contraseña nueva' : 'Invitación' }}</h1></header><main class="page">
    @if (found(); as f) {
      @if (f.mode === 'register') { <section class="panel hi"><ui-icon name="dumbbell"/><p>Te han invitado a <b>Ogagym</b>, para llevar tus entrenamientos. Cada cuenta ve solo lo suyo.</p></section> }
      @if (toApp(); as link) { <section class="panel"><h2>¿Tienes la aplicación?</h2><p class="muted">En ella el cronómetro sigue en la notificación y manejas la música.</p><a class="btn primary" [href]="link"><ui-icon name="device"/>Abrir en la aplicación</a><p class="muted">Si aún no la tienes, <a [href]="apk">descárgala</a>, instálala y vuelve a abrir este enlace. O sigue aquí, en el navegador.</p></section> }
      <enter-form [invited]="f" (done)="done($event)"/>
    } @else { <section class="panel" role="status"><p [class.error]="problem()">{{ problem() || 'Comprobando la invitación…' }}</p>
      @if (away()) { @if (a.native) { <label class="field"><span>Dirección de tu servidor</span><input name="server" [ngModel]="server()" (ngModelChange)="server.set($event)" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false"></label> }<button type="button" class="btn primary" (click)="check()">Volver a probar</button> }
      @else if (problem()) { <a class="btn" routerLink="/cuenta">Escribir otro código</a> }</section> }</main>`,
  styles: `.hi{grid-template-columns:auto minmax(0,1fr);align-items:center} .hi ui-icon{width:32px;height:32px;color:var(--accent)} p a{color:var(--accent);font-weight:600} p{overflow-wrap:anywhere}`,
})
export class InvitePage {
  readonly a = inject(Account); private readonly router = inject(Router); private readonly toast = inject(Toast); private readonly route = inject(ActivatedRoute); readonly apk = APK_URL;
  private readonly fragment = toSignal(this.route.fragment); private readonly query = toSignal(this.route.queryParamMap);
  private readonly code = computed(() => cleanCode(this.fragment() ?? '')); readonly server = linkedSignal(() => this.query()?.get('servidor') ?? '');
  readonly found = signal<{ mode: Mode; server: string; code: string; username: string } | null>(null); readonly problem = signal(''); /** No se ha llegado al servidor: se puede volver a probar. */ readonly away = signal(false);
  /** Desde el navegador de un Android, el mismo enlace para la aplicación. */
  readonly toApp = computed(() => (!this.a.native && /Android/.test(navigator.userAgent) && this.found() ? appLink(location.origin, this.found()!.code) : ''));
  constructor() { effect(() => { this.code(); this.query(); void this.check(); }); }
  private turn = 0;
  async check() {
    const n = ++this.turn, code = this.code(); this.found.set(null); this.away.set(false); this.problem.set('');
    if (!code) { this.problem.set('A este enlace le falta el código. Pide que te lo vuelvan a enviar.'); return; }
    try { const i = await this.a.invite(this.server(), code); if (n === this.turn) this.found.set({ mode: i.kind === 'password' ? 'reset' : 'register', server: this.server(), code, username: i.username ?? '' }); }
    catch (e: any) { if (n === this.turn) { this.problem.set(e.message); this.away.set(e.code !== 'invite'); } }
  }
  done(m: Mode) { this.toast.show(m === 'reset' ? 'Contraseña cambiada' : `Cuenta creada. Hola, ${this.a.user()!.username}`); void this.router.navigateByUrl('/', { replaceUrl: true }); }
}
