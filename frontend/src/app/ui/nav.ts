import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon } from './icon';

/** Las cuatro partes de la aplicación, siempre abajo. */
@Component({
  selector: 'ui-nav', imports: [RouterLink, RouterLinkActive, Icon], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<nav aria-label="Principal">@for (t of tabs; track t[0]) { <a [routerLink]="t[0]" routerLinkActive="on" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page"><ui-icon [name]="t[1]"/>{{ t[2] }}</a> }</nav>`,
  styles: `:host{position:sticky;bottom:0;z-index:3;background:var(--surface);border-top:1px solid var(--line);padding-bottom:var(--bottom)} :host(.inline){position:static;background:none;padding:0} nav{display:flex;flex-wrap:wrap;max-width:720px;margin:0 auto}
    a{flex:1 1 5rem;display:grid;justify-items:center;align-content:center;gap:2px;min-height:60px;padding:6px 2px;font-size:.8125rem;line-height:1.2;font-weight:600;color:var(--muted);text-decoration:none} a ui-icon{width:24px;height:24px} .on{color:var(--accent)}`,
})
export class Nav { readonly tabs = [['/', 'dumbbell', 'Sesión'], ['/preparar', 'list', 'Preparar'], ['/progreso', 'chart', 'Progreso'], ['/ajustes', 'settings', 'Ajustes']] as const; }
