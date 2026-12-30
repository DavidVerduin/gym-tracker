import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { cleanUser, userProblem } from '@shared/src/account.js';
import { Admin, type Fresh, type Person } from '../core/admin';
import { Toast } from '../core/toast';
import { Icon } from './icon';

/** Lo que se puede hacer con una cuenta. Con la propia, solo lo que no deja a nadie fuera por error. */
@Component({
  selector: 'person-form', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="person-title" (close)="id.set('')">@if (p(); as p) { <h2 id="person-title">{{ p.username }}</h2>
    <p class="error" role="alert">{{ error() }}</p>
    <form novalidate (submit)="$event.preventDefault(); rename(p, name.value)"><label class="field"><span>Usuario</span><input #name name="username" [value]="p.username" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="btn" [disabled]="busy()">Cambiar el nombre</button><p class="muted">Es con el que entra. Si lo cambias, dile el nuevo.</p></form>
    <label class="switch"><span><b>Administra</b><small>Puede invitar y gestionar todas las cuentas</small></span><input #admin type="checkbox" role="switch" [checked]="p.admin" [disabled]="busy()" (change)="rule(p, admin)"></label>
    @if (!p.you) {
      @if (!p.blocked) { <button type="button" class="btn" [disabled]="busy()" (click)="reset(p)"><ui-icon name="key"/>Enlace para otra contraseña</button> }
      <button type="button" class="btn" [disabled]="busy()" (click)="block(p)"><ui-icon name="lock"/>{{ p.blocked ? 'Desbloquear' : 'Bloquear' }}</button>
      <form novalidate class="gone" (submit)="$event.preventDefault(); remove(p, typed.value)"><label class="field"><span>Para borrar la cuenta y todo lo que ha entrenado, escribe «{{ p.username }}»</span><input #typed name="typed" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="btn danger" [disabled]="busy()"><ui-icon name="trash"/>Borrar la cuenta</button></form> }
    @else { <p class="muted">Es tu cuenta. La contraseña se cambia en Ajustes → Cuenta.</p> }
    <div class="act"><button type="button" class="btn" (click)="box.close()">Cerrar</button></div> }</dialog>`,
  styles: `dialog[open],form{display:grid;gap:14px} h2,span{overflow-wrap:anywhere} .error:empty{display:none} .switch{display:flex;justify-content:space-between;align-items:center;gap:12px} .switch :is(b,small){display:block} .switch small{color:var(--muted)} .switch input{flex:none} .gone{padding-top:14px;border-top:1px solid var(--line)}`,
})
export class PersonForm {
  private readonly admin = inject(Admin); private readonly toast = inject(Toast); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box');
  readonly id = signal(''); readonly p = computed(() => this.admin.people()?.find((x) => x.id === this.id())); readonly busy = signal(false); readonly error = signal('');
  /** Un enlace recién creado, que enseña la pantalla. */
  readonly made = output<Fresh & { username: string }>();
  open(p: Person) { this.error.set(''); this.id.set(p.id); this.box().nativeElement.showModal(); }
  /** Hace algo y lo dice. Si falla, el motivo sale aquí mismo: los avisos de abajo quedarían tapados. */
  private async run<T>(fn: () => Promise<T>, said: string, close = true) {
    this.error.set(''); this.busy.set(true);
    try { const r = await fn(); if (close) this.box().nativeElement.close(); if (said) this.toast.show(said); return r; } catch (e: any) { if (e.code !== 'cancel') this.error.set(e.message); if (e.code === 'admin') this.box().nativeElement.close(); return null; } finally { this.busy.set(false); }
  }
  async rename(p: Person, text: string) { const username = cleanUser(text), bad = userProblem(username); if (bad) return this.error.set(bad); if (username !== p.username) await this.run(() => this.admin.change(p.id, { username }), `Ahora se llama «${username}»`); }
  async rule(p: Person, box: HTMLInputElement) {
    const on = box.checked; if (p.you && !on && !confirm('Dejarás de ver esta pantalla, y solo otra persona que administre podrá devolvértela. ¿Seguir?')) { box.checked = true; return; }
    if ((await this.run(() => this.admin.change(p.id, { admin: on }), on ? `«${p.username}» ya administra` : `«${p.username}» ya no administra`)) === null) box.checked = p.admin;
  }
  async reset(p: Person) { const r = await this.run(() => this.admin.password(p.id), ''); if (r) this.made.emit({ ...r, username: p.username }); }
  async block(p: Person) { if (p.blocked || confirm(`«${p.username}» no podrá entrar ni sincronizar hasta que la desbloquees. No se borra nada. ¿Bloquearla?`)) await this.run(() => this.admin.change(p.id, { blocked: !p.blocked }), p.blocked ? `«${p.username}» ya puede volver a entrar` : `«${p.username}» está bloqueada`); }
  async remove(p: Person, typed: string) { if (cleanUser(typed) !== p.username) return this.error.set(`Escribe «${p.username}» para borrarla`); await this.run(() => this.admin.remove(p), `Cuenta «${p.username}» borrada`); }
}
