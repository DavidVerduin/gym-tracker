import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { cleanCode, cleanUser, PASSWORD_MIN, passwordProblem, userProblem } from '@shared/src/account.js';
import { serverUrl } from '@shared/src/server.js';
import { Account } from '../core/account';
import { Data } from '../core/data';
import { Links } from '../core/links';
import { Icon } from './icon';

export type Mode = 'login' | 'register' | 'reset';
type Field = 'server' | 'code' | 'user' | 'password';
/** Entrar, crear una cuenta o poner una contraseña nueva. En la APK pide además la dirección del servidor. */
@Component({
  selector: 'enter-form', imports: [FormsModule, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<form class="panel" (ngSubmit)="go()">
    <h2>{{ title() }}</h2>
    @if (!a.user() && !invited()) { <div class="two" role="group" aria-label="¿Tienes cuenta?"><button type="button" [attr.aria-pressed]="mode() === 'login'" (click)="turn('login')">Ya tengo cuenta</button><button type="button" [attr.aria-pressed]="mode() === 'register'" (click)="turn('register')">Crear una cuenta</button></div> }
    <p class="muted">{{ about() }}</p>
    @if (a.native) { <label class="field"><span>Dirección de tu servidor</span><input name="server" [ngModel]="server()" (ngModelChange)="put(server, $event)" inputmode="url" autocapitalize="none" autocomplete="url" spellcheck="false" required [attr.aria-invalid]="bad()?.field === 'server' || null" aria-describedby="enter-error"></label>
      @if (plain()) { <p class="note"><ui-icon name="alert"/><span>Esta dirección va sin cifrar. Úsala solo en la red de casa o con Tailscale.</span></p> } }
    @if (mode() === 'register' && !invited()) { <label class="field"><span>Código de la invitación</span><input name="code" [ngModel]="code()" (ngModelChange)="put(code, $event)" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX" required [attr.aria-invalid]="bad()?.field === 'code' || null" aria-describedby="enter-error"></label><p class="muted">También puedes pegar aquí el enlace entero.</p> }
    <label class="field"><span>Usuario</span><input name="user" [ngModel]="username()" (ngModelChange)="username.set($event)" autocomplete="username" autocapitalize="none" spellcheck="false" required [readonly]="mode() === 'reset'" [attr.aria-invalid]="bad()?.field === 'user' || null" aria-describedby="enter-error"></label>
    <label class="field"><span>{{ mode() === 'reset' ? 'Contraseña nueva' : 'Contraseña' }}</span><input name="password" [type]="see() ? 'text' : 'password'" [ngModel]="password()" (ngModelChange)="password.set($event)" [autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'" autocapitalize="none" spellcheck="false" required [attr.aria-invalid]="bad()?.field === 'password' || null" [attr.aria-describedby]="mode() === 'login' ? 'enter-error' : 'enter-hint enter-error'"></label>
    @if (mode() !== 'login') { <p class="muted" id="enter-hint">{{ min }} caracteres o más. Tres o cuatro palabras sueltas son fáciles de recordar y difíciles de adivinar.</p>
      <label class="see"><input type="checkbox" name="see" [ngModel]="see()" (ngModelChange)="see.set($event)">Ver lo que escribo</label> }
    <p class="error" role="alert" id="enter-error">{{ bad()?.text }}</p>
    <button class="btn primary" [disabled]="busy()">{{ busy() ? 'Un momento…' : mode() === 'login' ? 'Entrar' : mode() === 'register' ? 'Crear cuenta' : 'Guardar y entrar' }}</button></form>`,
  styles: `p{overflow-wrap:anywhere} .note{display:flex;gap:8px;font-size:.9375rem} .error:empty{display:none} [aria-invalid]{border-color:var(--bad)} input[readonly]{color:var(--muted)}
    .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(9rem,100%),1fr));gap:4px;padding:4px;border-radius:16px;background:var(--bg)} .two button{min-height:48px;padding:6px 10px;border:0;border-radius:12px;background:none;color:var(--muted);font-weight:600} .two [aria-pressed=true]{background:var(--raised);color:var(--text)}
    .see{display:flex;align-items:center;gap:10px;min-height:44px} .see input{width:22px;height:22px;accent-color:var(--accent)}`,
})
export class EnterForm {
  readonly a = inject(Account); private readonly d = inject(Data); private readonly links = inject(Links); private readonly host = inject<ElementRef<HTMLElement>>(ElementRef); readonly min = PASSWORD_MIN;
  /** Con una invitación ya comprobada: para qué es, dónde y de quién. */
  readonly invited = input<{ mode: Mode; server: string; code: string; username: string } | null>(null); readonly done = output<Mode>();
  readonly mode = linkedSignal<Mode>(() => this.invited()?.mode ?? 'login'); readonly server = linkedSignal(() => this.invited()?.server || this.a.access()?.server || ''); readonly code = linkedSignal(() => this.invited()?.code ?? '');
  readonly username = linkedSignal(() => this.invited()?.username || (this.mode() === 'register' ? '' : (this.a.user()?.username ?? ''))); readonly password = signal(''); readonly see = signal(false);
  readonly busy = signal(false); readonly bad = signal<{ text: string; field?: Field } | null>(null);
  readonly plain = computed(() => { try { return serverUrl(this.server()).plain; } catch { return false; } });
  readonly title = computed(() => (this.mode() === 'register' ? 'Crea tu cuenta' : this.mode() === 'reset' ? 'Pon una contraseña nueva' : this.a.user() ? 'Vuelve a entrar' : 'Entrar'));
  readonly about = computed(() => ({
    login: this.a.user() ? 'El servidor ya no reconoce este dispositivo. Lo que tienes apuntado sigue aquí y se subirá al entrar.' : 'Ahora lo que apuntas se guarda solo en este dispositivo. Al entrar se sube a tu servidor y lo ves también en los demás.',
    register: this.invited() ? 'Elige un usuario y una contraseña. Lo que tengas apuntado aquí sin cuenta se subirá a ella.' : 'Necesitas una invitación de quien administra el servidor. Lo que ya tienes apuntado aquí se subirá a tu cuenta.',
    reset: 'La anterior deja de valer, y tus otros dispositivos tendrán que volver a entrar. No se pierde nada de lo apuntado.',
  })[this.mode()]);

  turn(m: Mode) { const name = this.username(); this.mode.set(m); this.username.set(name); this.bad.set(null); }
  /** Donde va la dirección o el código se puede pegar el enlace entero. */
  put(where: { set(v: string): void }, text: string) { where.set(text); this.links.open(text); }
  /** Lo que se puede saber sin preguntar al servidor. */
  private wrong(m: Mode): { text: string; field: Field } | null {
    if (this.a.native) try { serverUrl(this.server()); } catch (e: any) { return { text: e.message, field: 'server' }; }
    if (m === 'login') return null;
    if (!cleanCode(this.code())) return { text: 'El código son 12 letras y números. Está en tu invitación', field: 'code' };
    const name = m === 'register' && userProblem(cleanUser(this.username())), pass = passwordProblem(this.password(), this.username());
    return name ? { text: name, field: 'user' } : pass ? { text: pass, field: 'password' } : null;
  }
  private show(b: { text: string; field?: Field }) { this.bad.set(b); if (b.field) this.host.nativeElement.querySelector<HTMLInputElement>(`[name=${b.field}]`)?.focus(); }
  private readonly ask = (old: string, n: number) => confirm(`Lo que hay en este dispositivo es de «${old}»${n ? ` y ${n === 1 ? 'falta 1 cambio' : `faltan ${n} cambios`} por subir` : ''}. Si entras con otra cuenta, se borra de aquí. ¿Seguir?`);
  async go() {
    const m = this.mode(), [server, code, name, pass] = [this.server(), cleanCode(this.code()) ?? '', cleanUser(this.username()), this.password()], bad = this.wrong(m), old = this.a.user(); this.bad.set(null);
    if (bad) return this.show(bad);
    this.busy.set(true);
    try {
      // Crear una cuenta o cambiar una contraseña no tiene vuelta atrás: aquí se pregunta antes.
      if (m === 'register' && !this.invited() && (await this.a.invite(server, code)).kind === 'password') return this.links.go(this.a.native ? serverUrl(server).url : '', code);
      const sure = m !== 'login' && !!old && (m === 'register' || old.username !== name);
      if (sure && !this.ask(old.username, this.d.pending())) return;
      const join = () => (m === 'login' ? this.a.login(server, name, pass) : m === 'register' ? this.a.register(server, code, name, pass) : this.a.reset(server, code, pass));
      if (await this.d.enter(join, sure ? () => true : this.ask, this.invited() ? '/' : undefined)) { this.password.set(''); this.done.emit(m); }
    } catch (e: any) { this.show({ text: e.message, field: ({ invite: 'code', user: 'user' } as Record<string, Field>)[e.code] ?? (e.status === 0 && this.a.native ? 'server' : undefined) }); } finally { this.busy.set(false); }
  }
}
