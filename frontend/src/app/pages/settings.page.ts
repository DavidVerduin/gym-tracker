import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AUTO, themeOf, THEMES } from '@shared/src/themes.js';
import { Account } from '../core/account';
import { Awake } from '../core/awake';
import { Look } from '../core/look';
import { Toast } from '../core/toast';
import { Icon } from '../ui/icon';
import { Nav } from '../ui/nav';

/** Los ajustes: colores, pantalla y cuenta. */
@Component({
  selector: 'page-settings', imports: [RouterLink, Icon, Nav], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Ajustes</h1></header><main class="page">
    <fieldset class="panel"><legend class="sr">Colores</legend><h2 aria-hidden="true">Colores</h2><div class="themes">@for (t of themes; track t.id) { <label [style.background]="t.look.vars.surface" [style.color]="t.look.vars.text" [style.border-color]="t.look.vars.line">
      <input type="radio" name="theme" [value]="t.id" [checked]="look.choice() === t.id" (change)="set(t.id)"><span class="dots" aria-hidden="true">@if (look.choice() === t.id) { <ui-icon name="check"/> } @else { <i [style.background]="t.look.vars.accent"></i><i [style.background]="t.look.vars.raised"></i><i [style.background]="t.look.vars.bg"></i> }</span><b>{{ t.name }}</b></label> }</div>
      <p class="muted">«Automático» usa Menta de día y Noche de noche, según el modo del móvil.</p></fieldset>
    <label class="panel row switch"><ui-icon name="sun"/><span><b>Pantalla encendida</b><small>No se apaga mientras haya una sesión en marcha</small></span><input type="checkbox" role="switch" [checked]="awake.wanted()" (change)="stay($any($event.target).checked)"></label>
    <a class="panel row" routerLink="/cuenta"><ui-icon name="user"/><span><b>Cuenta</b><small>{{ a.user() ? a.user()!.username : 'Entra para sincronizar con tus otros dispositivos' }}</small></span><ui-icon name="go"/></a></main><ui-nav/>`,
  styles: `fieldset{border:0;margin:0} .themes label{position:relative;display:flex;align-items:center;gap:10px;min-height:64px;padding:8px 14px;border:2px solid;border-radius:16px;cursor:pointer} .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(9.5rem,100%),1fr));gap:10px} .themes label:first-child{grid-column:1/-1} .themes b{flex:1;min-width:0;overflow-wrap:anywhere}
    .themes input{position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0;cursor:pointer} .themes label:has(:checked){outline:3px solid var(--accent);outline-offset:2px} label:has(:focus-visible){outline:3px solid var(--text);outline-offset:3px}
    .dots{display:flex;justify-content:center;width:46px} .dots i{width:20px;height:20px;border-radius:50%;margin-right:-7px;box-shadow:0 0 0 1px color-mix(in srgb,currentColor 35%,transparent)} .dots i:last-child{margin-right:0}
    .switch{cursor:pointer} .switch input{appearance:none;width:52px;height:32px;margin:0;border-radius:99px;background:var(--line);cursor:pointer;transition:background .15s} .switch input::before{content:'';display:block;width:24px;height:24px;margin:4px;border-radius:50%;background:var(--surface);transition:translate .15s} .switch input:checked{background:var(--accent)} .switch input:checked::before{translate:20px}`,
})
export class SettingsPage {
  readonly look = inject(Look); readonly awake = inject(Awake); readonly a = inject(Account); private readonly toast = inject(Toast);
  readonly themes = [{ id: AUTO, name: 'Automático', look: themeOf(AUTO, matchMedia('(prefers-color-scheme: dark)').matches) }, ...THEMES.map((t) => ({ id: t.id, name: t.name, look: t }))];
  stay(on: boolean) { void this.toast.try(() => this.awake.set(on)); }
  set(id: string) { void this.toast.try(() => this.look.set(id)); }
}
