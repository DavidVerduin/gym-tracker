import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AUTO, themeOf, THEMES } from '@shared/src/themes.js';
import { APK_URL } from '@shared/src/version.js';
import { Account } from '../core/account';
import { Awake } from '../core/awake';
import { Look } from '../core/look';
import { Release } from '../core/release';
import { Toast } from '../core/toast';
import { Tours } from '../core/tours';
import { Week } from '../core/week';
import { Icon } from '../ui/icon';
import { MuscleWatch } from '../ui/muscle-watch';
import { Nav } from '../ui/nav';
import { NewVersion } from '../ui/new-version';

/** Los ajustes: colores, pantalla y cuenta. */
@Component({
  selector: 'page-settings', imports: [RouterLink, Icon, MuscleWatch, Nav, NewVersion], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><h1>Ajustes</h1></header><main class="page"><new-version [always]="true"/>
    <fieldset class="panel"><legend class="sr">Colores</legend><h2 aria-hidden="true">Colores</h2><div class="themes">@for (t of themes; track t.id) { <label [style.background]="t.look.vars.surface" [style.color]="t.look.vars.text" [style.border-color]="t.look.vars.line">
      <input type="radio" name="theme" [value]="t.id" [checked]="look.choice() === t.id" (change)="set(t.id)"><span class="dots" aria-hidden="true">@if (look.choice() === t.id) { <ui-icon name="check"/> } @else { <i [style.background]="t.look.vars.accent"></i><i [style.background]="t.look.vars.raised"></i><i [style.background]="t.look.vars.bg"></i> }</span><b>{{ t.name }}</b></label> }</div>
      <p class="muted">«Automático» usa Menta de día y Noche de noche, según el modo del móvil.</p></fieldset>
    <label class="panel row switch"><ui-icon name="sun"/><span><b>Pantalla encendida</b><small>No se apaga mientras haya una sesión en marcha</small></span><input type="checkbox" role="switch" [checked]="awake.wanted()" (change)="stay($any($event.target).checked)"></label>
    <button type="button" class="panel row" (click)="watch.open()"><ui-icon name="dumbbell"/><span><b>Músculos que vigilar</b><small>{{ week.watch().length ? week.watch().length + ' de 17. Avisa si alguno se queda sin trabajar en la semana' : 'Ninguno: no hay avisos al preparar una sesión' }}</small></span><ui-icon name="go"/></button><muscle-watch #watch/>
    <a class="panel row" routerLink="/mapas"><ui-icon name="map"/><span><b>Mapas sin conexión</b><small>Guarda la zona donde corres para verla aunque no haya cobertura</small></span><ui-icon name="go"/></a>
    <a class="panel row" routerLink="/cuenta"><ui-icon name="user"/><span><b>Cuenta</b><small>{{ a.user() ? a.user()!.username : 'Entra para sincronizar con tus otros dispositivos' }}</small></span><ui-icon name="go"/></a>
    @if (a.user()?.admin) { <a class="panel row" routerLink="/cuentas"><ui-icon name="users"/><span><b>Cuentas de la casa</b><small>Invitar a alguien y gestionar quién entra</small></span><ui-icon name="go"/></a> }
    @if (r.prompt()) { <button type="button" class="panel row" (click)="r.install()"><ui-icon name="download"/><span><b>Instalar en este equipo</b><small>Se abre como una aplicación más, también sin conexión</small></span><ui-icon name="go"/></button> }
    <button type="button" class="panel row" data-tour="otra-vez" (click)="tours.again()"><ui-icon name="help"/><span><b>Volver a ver los tutoriales</b><small>Salen otra vez al entrar en cada pantalla</small></span><ui-icon name="go"/></button>
    @if (a.native) { @if (r.current()) { <p class="muted">Versión {{ r.current() }}</p> } } @else { <a class="panel row" [href]="apk"><ui-icon name="device"/><span><b>Aplicación para Android</b><small>Descarga la última versión. Es la que tiene el cronómetro en la notificación y la música</small></span><ui-icon name="go"/></a> }</main><ui-nav/>`,
  styles: `button.panel{width:100%;border:0;text-align:left} fieldset{border:0;margin:0} .themes label{position:relative;display:flex;align-items:center;gap:10px;min-height:64px;padding:8px 14px;border:2px solid;border-radius:16px;cursor:pointer} .themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(9.5rem,100%),1fr));gap:10px} .themes label:first-child{grid-column:1/-1} .themes b{flex:1;min-width:0;overflow-wrap:anywhere}
    .themes input{position:absolute;inset:0;opacity:0;width:100%;height:100%;margin:0;cursor:pointer} .themes label:has(:checked){outline:3px solid var(--accent);outline-offset:2px} label:has(:focus-visible){outline:3px solid var(--text);outline-offset:3px}
    .dots{display:flex;justify-content:center;width:46px} .dots i{width:20px;height:20px;border-radius:50%;margin-right:-7px;box-shadow:0 0 0 1px color-mix(in srgb,currentColor 35%,transparent)} .dots i:last-child{margin-right:0}`,
})
export class SettingsPage {
  readonly week = inject(Week); readonly tours = inject(Tours);
  readonly look = inject(Look); readonly r = inject(Release); readonly apk = APK_URL; readonly awake = inject(Awake); readonly a = inject(Account); private readonly toast = inject(Toast);
  readonly themes = [{ id: AUTO, name: 'Automático', look: themeOf(AUTO, matchMedia('(prefers-color-scheme: dark)').matches) }, ...THEMES.map((t) => ({ id: t.id, name: t.name, look: t }))];
  constructor() { this.a.refresh().catch(() => {}); }
  stay(on: boolean) { void this.toast.try(() => this.awake.set(on)); }
  set(id: string) { void this.toast.try(() => this.look.set(id)); }
}
