import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { readInvite, showCode } from '@shared/src/account.js';

const Native = registerPlugin<{ addListener(event: 'open', f: (e: { url: string }) => void): Promise<PluginListenerHandle> }>('Link');
/** Los enlaces de invitación: los que Android abre con la aplicación y los que se pegan en un campo. */
@Injectable({ providedIn: 'root' })
export class Links {
  private readonly router = inject(Router);
  constructor() { if (Capacitor.isPluginAvailable('Link')) void Native.addListener('open', ({ url }) => this.open(url)); }
  /** Si ahí hay una invitación, lleva a su pantalla con todo puesto. */
  open(text: string) { const i = readInvite(text); if (i) this.go(i.server, i.code); return !!i; }
  go(server: string, code: string) { void this.router.navigate(['/invitacion'], { queryParams: { servidor: server || null }, fragment: showCode(code) }); }
}
