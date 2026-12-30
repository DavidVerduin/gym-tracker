import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import qrcode from 'qrcode-generator';
import { inviteLink } from '@shared/src/account.js';
import { serverUrl } from '@shared/src/server.js';
import { Account } from '../core/account';
import type { Fresh } from '../core/admin';
import { canShare, copy, share } from '../core/share';
import { Icon } from './icon';

const KEY = 'gym.direccion', until = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
/** El QR de un texto en un solo trazo, con el margen blanco que necesitan los lectores. */
export function drawQr(text: string) {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let w = 0; while (x + w < n && q.isDark(y, x + w)) w++; if (w) { d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; } }
  return { d, size: n + 8 };
}
/** El enlace recién creado y su QR, para darlo. Es la única vez que se ve. */
@Component({
  selector: 'invite-link', imports: [Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #box aria-labelledby="link-title" (close)="what.set(null)">@if (what(); as w) { <h2 id="link-title">{{ w.username ? 'Contraseña nueva para «' + w.username + '»' : w.note ? 'Invitación para ' + w.note : 'Invitación' }}</h2>
    @if (link().text; as l) { <svg role="img" aria-label="Código QR del enlace" [attr.viewBox]="'0 0 ' + qr().size + ' ' + qr().size" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path [attr.d]="qr().d" fill="black"/></svg>
      <p class="link" #text>{{ l }}</p>
      <div class="act"><button type="button" class="btn" (click)="copy()"><ui-icon name="copy"/>Copiar</button>@if (shares) { <button type="button" class="btn primary" (click)="share(l)"><ui-icon name="share"/>Compartir</button> }</div> }
    <p role="status" class="said">{{ said() }}</p>
    <label class="field"><span>Dirección del servidor</span><input name="address" [value]="address()" (input)="move($any($event.target).value)" inputmode="url" autocapitalize="none" autocomplete="off" spellcheck="false" [attr.aria-invalid]="link().error ? true : null" aria-describedby="link-hint"></label>
    <p id="link-hint" [class.error]="link().error" [class.muted]="!link().error">{{ link().error || hint() }}</p>
    <p class="muted">Vale una sola vez, hasta el {{ date(w.expiresAt) }}. Al cerrar no se puede volver a ver: si se pierde, haz otro.</p>
    <div class="act"><button type="button" class="btn" (click)="box.close()">Hecho</button></div> }</dialog>`,
  styles: `dialog[open]{display:grid;gap:14px} svg{width:min(100%,264px);margin:0 auto;border-radius:16px} .link{padding:12px 14px;border-radius:14px;background:var(--bg);overflow-wrap:anywhere;user-select:all;text-align:center} .act{flex-wrap:wrap} .act .btn{flex:1 1 8rem} .said:empty{display:none} .said{text-align:center;font-weight:600}`,
})
export class InviteLink {
  private readonly a = inject(Account); private readonly box = viewChild.required<ElementRef<HTMLDialogElement>>('box'); private readonly text = viewChild<ElementRef<HTMLElement>>('text');
  readonly what = signal<(Fresh & { note?: string; username?: string }) | null>(null); readonly shares = canShare(); readonly said = signal('');
  /** Con la que se llega desde aquí, o la última que se puso a mano: la de casa y la de fuera pueden ser distintas. */
  readonly address = signal('');
  readonly link = computed(() => { try { return { text: inviteLink(serverUrl(this.address()).url, this.what()?.code ?? ''), error: '' }; } catch (e: any) { return { text: '', error: e.message as string }; } });
  readonly qr = computed(() => drawQr(this.link().text));
  readonly hint = computed(() => { const { url, plain } = serverUrl(this.address()); return /\/\/(localhost|127\.)/.test(url) ? 'Esta dirección solo vale en este mismo equipo. Pon la que se use desde los demás.' : plain ? 'Tiene que valer desde el móvil de la otra persona. Esta va sin cifrar: solo para la red de casa o Tailscale.' : 'Tiene que valer desde el móvil de la otra persona.'; });
  open(w: Fresh & { note?: string; username?: string }) { this.said.set(''); this.address.set(localStorage.getItem(KEY) || this.a.access()?.server || location.origin); this.what.set(w); this.box().nativeElement.showModal(); }
  move(text: string) { this.said.set(''); this.address.set(text); if (!this.link().error) localStorage.setItem(KEY, text); }
  date(ms: number) { return until.format(ms); }
  async copy() { this.said.set((await copy(this.text()!.nativeElement)) ? 'Enlace copiado' : 'No se ha podido copiar. Está seleccionado: cópialo a mano'); }
  async share(link: string) { try { await share(`${this.what()!.username ? 'Abre este enlace para poner una contraseña nueva en Ogagym' : 'Te invito a Ogagym. Abre este enlace para crear tu cuenta'}: ${link}`); } catch { this.said.set('No se ha podido compartir. Copia el enlace'); } }
}
