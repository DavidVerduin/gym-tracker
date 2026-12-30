import { ChangeDetectionStrategy, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Account } from '../core/account';

/** Vuelve a pedir la contraseña antes de administrar, por si alguien ha cogido un dispositivo abierto. */
@Component({
  selector: 'ui-unlock', changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="unlock-title" (close)="end()"><form novalidate (submit)="$event.preventDefault(); go()"><h2 id="unlock-title">Escribe tu contraseña</h2><p class="muted">Administrar las cuentas la pide cada 15 minutos, por si otra persona coge este dispositivo.</p>
    <input name="user" [value]="a.user()?.username" autocomplete="username" hidden readonly>
    <label class="field"><span>Tu contraseña</span><input #pass name="password" type="password" autocomplete="current-password" [attr.aria-invalid]="error() ? true : null" aria-describedby="unlock-error"></label>
    <p class="error" role="alert" id="unlock-error">{{ error() }}</p>
    <div class="act"><button type="button" class="btn" (click)="box.close()">Cancelar</button><button class="btn primary" [disabled]="busy()">Seguir</button></div></form></dialog>`,
  styles: `form{display:grid;gap:14px} .error:empty{display:none}`,
})
export class Unlock {
  readonly a = inject(Account); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box'); private readonly pass = viewChild.required<ElementRef<HTMLInputElement>>('pass');
  readonly error = signal(''); readonly busy = signal(false); private ok = false; private done: (ok: boolean) => void = () => {};
  /** Verdadero cuando la ha puesto bien; falso si lo deja. */
  open() { this.ok = false; this.error.set(''); this.box().nativeElement.showModal(); this.pass().nativeElement.focus(); return new Promise<boolean>((r) => { this.done = r; }); }
  async go() {
    const i = this.pass().nativeElement; this.busy.set(true); this.error.set('');
    try { await this.a.confirm(i.value); this.ok = true; this.box().nativeElement.close(); } catch (e: any) { this.error.set(e.message); i.select(); } finally { this.busy.set(false); }
  }
  end() { this.pass().nativeElement.value = ''; this.done(this.ok); }
}
