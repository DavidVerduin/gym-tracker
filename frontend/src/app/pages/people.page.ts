import { ChangeDetectionStrategy, Component, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Account } from '../core/account';
import { Admin, type Invite, type Person } from '../core/admin';
import { Toast } from '../core/toast';
import { Back } from '../ui/back';
import { Icon } from '../ui/icon';
import { InviteLink } from '../ui/invite-link';
import { PersonForm } from '../ui/person-form';
import { Unlock } from '../ui/unlock';

const day = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
/** Las cuentas del servidor: invitar y gestionar a quien ya tiene una. */
@Component({
  selector: 'page-people', imports: [FormsModule, RouterLink, Back, Icon, InviteLink, PersonForm, Unlock], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/ajustes"/><h1>Cuentas de la casa</h1></header><main class="page">
    @if (!a.user()?.admin) { <section class="panel"><p>Aquí solo entra quien administra el servidor.</p><a class="btn" routerLink="/cuenta">Ir a tu cuenta</a></section> }
    @else if (!m.people()) { <section class="panel" role="status"><p>{{ error() || 'Cargando…' }}</p>@if (error()) { <button type="button" class="btn primary" (click)="load()">Volver a probar</button> }</section> }
    @else {
      <form class="panel" (ngSubmit)="invite()" aria-labelledby="invite"><h2 id="invite">Invitar</h2><p class="muted">Crea un enlace y un QR para que otra persona se haga su cuenta. Valen una sola vez.</p>
        <label class="field"><span>Para quién <small>(si quieres, para acordarte)</small></span><input name="note" [(ngModel)]="note" maxlength="60" autocomplete="off"></label>
        <label class="field"><span>Caduca</span><select name="days" [(ngModel)]="days"><option [ngValue]="1">En un día</option><option [ngValue]="7">En una semana</option><option [ngValue]="30">En un mes</option></select></label>
        <button class="btn primary" [disabled]="busy()"><ui-icon name="plus"/>Crear invitación</button></form>
      @if (m.invites().length) { <section class="panel" aria-labelledby="open"><h2 id="open">Sin usar</h2><ul>@for (i of m.invites(); track i.id) { <li><span><b>{{ name(i) }}</b><small>Creada el {{ date(i.createdAt) }} · caduca el {{ date(i.expiresAt) }}</small></span><button type="button" class="btn" [attr.aria-label]="'Anular ' + name(i)" (click)="cancel(i)">Anular</button></li> }</ul></section> }
      <section class="panel" aria-labelledby="people"><h2 id="people">Cuentas</h2><ul>@for (p of m.people(); track p.id) { <li><span><b>{{ p.username }}</b>@for (t of tags(p); track t) { <i>{{ t }}</i> }<small>{{ seen(p) }}</small></span><button type="button" class="btn" [attr.aria-label]="'Gestionar ' + p.username" (click)="form.open(p)">Gestionar</button></li> }</ul>
        <p class="muted">Ves quién hay y cuándo entró, no lo que entrena.</p></section> }</main>
    <person-form #form (made)="link.open($event)"/><invite-link #link/><ui-unlock/>`,
  styles: `ul{list-style:none;padding:0;display:grid;gap:14px} li{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px} li>span{flex:1 1 9rem;min-width:0;overflow-wrap:anywhere} small{color:var(--muted);font-weight:500} li small{display:block} i{display:inline-block;margin-left:8px;padding:1px 9px;border-radius:99px;background:var(--raised);font-style:normal;font-size:.875rem;font-weight:600}`,
})
export class PeoplePage {
  readonly a = inject(Account); readonly m = inject(Admin); private readonly toast = inject(Toast); private readonly unlock = viewChild.required(Unlock); private readonly link = viewChild.required(InviteLink);
  note = ''; days = 7; readonly busy = signal(false); readonly error = signal('');
  constructor() {
    this.m.people.set(null); this.a.refresh().catch(() => {}); let done = false;
    effect(() => { if (this.a.user()?.admin && !done) { done = true; this.m.ask = () => this.unlock().open(); void this.load(); } });
    // Con el enlace dado, al volver a esta pantalla o cerrarlo se mira si ya se ha usado.
    effect((clean) => { const look = () => { if (!document.hidden && this.m.people() && this.a.user()?.admin) this.peek(); }; document.addEventListener('visibilitychange', look); clean(() => document.removeEventListener('visibilitychange', look)); });
    effect(() => { if (!this.link().what() && this.given) { this.given = false; this.peek(); } });
  }
  private given = false;
  private peek() { this.m.load(true).catch(() => {}); }
  async load() { this.error.set(''); try { await this.m.load(); } catch (e: any) { this.error.set(e.message); } }
  async invite() {
    if (this.busy()) return; this.busy.set(true); const note = this.note.trim();
    try { const i = await this.m.invite(note, this.days); this.note = ''; this.given = true; this.link().open({ ...i, note }); } catch (e: any) { if (e.code !== 'cancel') this.toast.show(e.message, true); } finally { this.busy.set(false); }
  }
  async cancel(i: Invite) { if (confirm(`El enlace dejará de valer. ¿Anular ${this.name(i).toLowerCase()}?`)) await this.toast.try(() => this.m.cancel(i.id), 'Anulada: su enlace ya no vale'); }
  name(i: Invite) { return i.username ? `Contraseña nueva de ${i.username}` : i.note ? `Invitación para ${i.note}` : 'Invitación'; }
  tags(p: Person) { return [p.you && 'Tú', p.admin && 'Administra', p.blocked && 'Bloqueada'].filter((x) => !!x); }
  seen(p: Person) { return p.devices ? `${p.devices === 1 ? '1 dispositivo' : `${p.devices} dispositivos`} · visto el ${this.date(p.lastSeen!)}` : 'Ahora no ha entrado en ningún dispositivo'; }
  date(ms: number) { return day.format(ms); }
}
