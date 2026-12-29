import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AUTO, themeOf, THEMES } from '@shared/src/themes.js';
import { Account } from '../core/account';
import { Look } from '../core/look';
import { Toast } from '../core/toast';
import { Icon } from '../ui/icon';
import { Nav } from '../ui/nav';

/** Los ajustes: colores y cuenta. */
@Component({
  selector: 'page-settings', imports: [RouterLink, Icon, Nav], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Ajustes</h1></header><main class="page">
    <fieldset class="panel"><legend class="sr">Colores</legend><h2 aria-hidden="true">Colores</h2><div class="themes">@for (t of themes; track t.id) { <label [style.background]="t.look.vars.surface" [style.color]="t.look.vars.text" [style.border-color]="t.look.vars.line">
      <input type="radio" name="theme" [value]="t.id" [checked]="look.choice() === t.id" (change)="set(t.id)"><span class="dots" aria-hidden="true">@if (look.choice() === t.id) { <ui-icon name="check"/> } @else { <i [style.background]="t.look.vars.accent"></i><i [style.background]="t.look.vars.raised"></i><i [style.background]="t.look.vars.bg"></i> }</span><b>{{ t.name }}</b></label> }</div>
      <p class="muted">«Automático» usa Menta de día y Noche de noche, según el modo del móvil.</p></fieldset>
    <a class="panel row" routerLink="/cuenta"><ui-icon name="user"/><span><b>Cuenta</b><small>{{ a.user() ? a.user()!.username : 'Entra para sincronizar con tus otros dispositivos' }}</small></span><ui-icon name="go"/></a></main><ui-nav/>`,
  styles: `fieldset{border:0;margin:0} .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(9.5rem,100%),1fr));gap:10px} label{position:relative;display:flex;align-items:center;gap:10px;min-height:64px;padding:8px 14px;border:2px solid;border-radius:16px;cursor:pointer} label:first-child{grid-column:1/-1} label b{flex:1;min-width:0;overflow-wrap:anywhere}
    input{position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0;cursor:pointer} label:has(:checked){outline:3px solid var(--accent);outline-offset:2px} label:has(:focus-visible){outline:3px solid var(--text);outline-offset:3px}
    .dots{display:flex;justify-content:center;width:46px} .dots i{width:20px;height:20px;border-radius:50%;margin-right:-7px;box-shadow:0 0 0 1px color-mix(in srgb,currentColor 35%,transparent)} .dots i:last-child{margin-right:0}`,
})
export class SettingsPage {
  readonly look = inject(Look); readonly a = inject(Account); private readonly toast = inject(Toast);
  readonly themes = [{ id: AUTO, name: 'Automático', look: themeOf(AUTO, matchMedia('(prefers-color-scheme: dark)').matches) }, ...THEMES.map((t) => ({ id: t.id, name: t.name, look: t }))];
  set(id: string) { void this.toast.try(() => this.look.set(id)); }
}
