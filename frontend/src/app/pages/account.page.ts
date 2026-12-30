import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Account, type Device } from '../core/account';
import { Data } from '../core/data';
import { Toast } from '../core/toast';
import { Back } from '../ui/back';
import { EnterForm } from '../ui/enter-form';
import { Icon } from '../ui/icon';
import { NewVersion } from '../ui/new-version';

const when = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Entrar en la cuenta y, ya dentro, ver si todo está subido, qué dispositivos tienen acceso y cambiar la contraseña. */
@Component({
  selector: 'page-account', imports: [FormsModule, Back, EnterForm, Icon, NewVersion], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/ajustes"/><h1>Cuenta</h1></header><main class="page"><new-version [always]="true"/>
  @if (!a.user() || d.state() === 'login') { <enter-form/> }
  @else { <section class="panel" aria-labelledby="sync"><h2 id="sync">Hola, {{ a.user()!.username }}</h2><p role="status">{{ status() }}</p>@if (a.access()?.server; as s) { <p class="muted">{{ s }}</p> }<button type="button" class="btn" (click)="d.sync()"><ui-icon name="sync"/>Sincronizar ahora</button></section> }
  @if (problems().length) { <section class="panel" aria-labelledby="bad"><h2 id="bad">Cambios que el servidor no ha aceptado</h2><p class="muted">No se han guardado. Vuelve a apuntarlos si hacen falta.</p><ul>@for (p of problems(); track p.group) { <li><span>{{ p.error }}</span><button type="button" class="btn" (click)="d.dismiss(p.group)">Entendido</button></li> }</ul></section> }
  @if (a.user() && d.state() !== 'login') {
    <section class="panel" aria-labelledby="devices"><h2 id="devices">Dispositivos con acceso</h2>
      <ul>@for (x of devices(); track x.id) { <li><span><b>{{ x.label }}</b><small>{{ x.current ? 'Este dispositivo' : 'Visto por última vez: ' + date(x.lastSeen) }}</small></span>@if (!x.current) { <button type="button" class="btn" [attr.aria-label]="'Retirar ' + x.label" (click)="retire(x)">Retirar</button> }</li> } @empty { <li class="muted">{{ failed() || 'Cargando…' }}</li> }</ul></section>
    <form class="panel" (ngSubmit)="change()" aria-labelledby="pass"><h2 id="pass">Cambiar la contraseña</h2>
      <input name="user" [value]="a.user()!.username" autocomplete="username" hidden readonly>
      <label class="field"><span>Contraseña actual</span><input name="current" type="password" [(ngModel)]="current" autocomplete="current-password" required></label>
      <label class="field"><span>Contraseña nueva, de 10 caracteres o más</span><input name="fresh" type="password" [(ngModel)]="fresh" autocomplete="new-password" required></label>
      <button class="btn">Cambiar</button></form> }
  @if (a.user()) { <button type="button" class="btn danger" (click)="logout()">Cerrar sesión y borrar los datos de aquí</button> }</main>`,
  styles: `ul{list-style:none;padding:0;display:grid;gap:12px} li{display:flex;align-items:center;justify-content:space-between;gap:12px} li>span{min-width:0;overflow-wrap:anywhere} small{display:block;color:var(--muted)} p{overflow-wrap:anywhere}`,
})
export class AccountPage {
  readonly a = inject(Account); readonly d = inject(Data); private readonly toast = inject(Toast);
  current = ''; fresh = '';
  readonly failed = signal('');
  readonly devices = signal<Device[]>([]); readonly problems = signal<{ group: string; error: string }[]>([]);
  readonly status = computed(() => {
    const n = this.d.pending(), up = n === 1 ? 'Falta 1 cambio por subir' : `Faltan ${n} cambios por subir`;
    switch (this.d.state()) {
      case 'offline': return n ? `${up}. Se hará solo cuando haya conexión.` : 'No se llega al servidor. Puedes seguir apuntando.';
      case 'update': return 'Esta versión es antigua y no puede sincronizar. Actualízala: lo apuntado se conserva.';
      case 'wait': return `${n ? `${up}. ` : ''}El servidor tiene una versión anterior a la de esta app. Se subirá todo en cuanto se actualice: lo apuntado se conserva.`;
      case 'error': return `${n ? `${up}. ` : ''}El servidor no contesta bien. Se volverá a intentar.`;
      default: return n ? `${up}.` : this.d.ready() ? 'Todo está subido.' : 'Abriendo…';
    }
  });
  constructor() {
    effect(() => { if (this.a.user() && this.d.state() === 'ok') void this.load(); }); this.a.refresh().catch(() => {});
    effect(() => { this.d.rejected(); this.d.open().then(() => this.d.problems()).then((l) => this.problems.set(l)).catch(() => {}); });
  }
  date(ms: number) { return when.format(ms); }
  private async load() { try { this.devices.set(await this.a.devices()); this.failed.set(''); } catch (e: any) { this.failed.set(e.message); } }
  async retire(x: Device) { if (confirm(`«${x.label}» dejará de sincronizar hasta que vuelva a entrar. ¿Retirarlo?`)) { await this.toast.try(() => this.a.retire(x.id), 'Dispositivo retirado'); await this.load(); } }
  async change() { if (await this.toast.try(() => this.a.password(this.current, this.fresh), 'Contraseña cambiada. Los demás dispositivos tienen que volver a entrar')) { this.current = this.fresh = ''; await this.load(); } }
  async logout() {
    const n = this.d.pending();
    if (confirm(n ? `${n === 1 ? 'Falta 1 cambio' : `Faltan ${n} cambios`} por subir y se perderá al cerrar la sesión. ¿Cerrarla de todas formas?` : 'Se borrarán los datos de este dispositivo. En el servidor siguen. ¿Cerrar la sesión?')) await this.toast.try(() => this.d.logout());
  }
}
