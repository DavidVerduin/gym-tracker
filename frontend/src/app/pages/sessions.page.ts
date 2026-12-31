import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Data } from '../core/data';
import { History } from '../core/history';
import { Back } from '../ui/back';
import { Icon } from '../ui/icon';

const day = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric' }), month = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }), upper = (t: string) => t[0].toUpperCase() + t.slice(1);
/** Todas las sesiones hechas, por meses. Desde el resumen de cada una se corrige o se borra. */
@Component({
  selector: 'page-sessions', imports: [Back, Icon, RouterLink], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/progreso"/><h1>Sesiones hechas</h1></header>@if (data.ready()) { <main class="page"><div class="act"><a class="btn" routerLink="/otro-dia"><ui-icon name="plus"/>Apuntar otro día</a><a class="btn" routerLink="/cardio"><ui-icon name="cardio"/>Apuntar cardio</a></div>
    @for (m of months(); track m.name) { <section [attr.aria-label]="m.name"><h2>{{ m.name }}<small>{{ m.list.length === 1 ? '1 sesión' : m.list.length + ' sesiones' }}</small></h2><ul>@for (x of m.list; track x.s.id) { <li><a class="panel" [class.map]="x.shape" [routerLink]="['/hecha', x.s.id]"><b>{{ x.s.name }}</b><small>{{ x.day }} · {{ x.about }}@if (x.shape) {<span class="sr">. Con ruta</span>}</small>@if (x.shape; as d) { <svg viewBox="0 0 100 100" aria-hidden="true"><path [attr.d]="d"/></svg> }</a></li> }</ul></section> } @empty { <p class="muted">Aquí saldrán las sesiones que vayas terminando.</p> }</main> }`,
  styles: `section,ul{display:grid;gap:10px} ul{list-style:none;padding:0} li{content-visibility:auto;contain-intrinsic-size:auto 78px;border-radius:20px} h2 small{margin-left:8px;font:500 .9375rem/1.4 var(--body);color:var(--muted)} a.panel{gap:2px;padding:14px 18px;color:inherit;text-decoration:none;overflow-wrap:anywhere} a.panel small{color:var(--muted);font-size:.9375rem} .map{grid-template-columns:minmax(0,1fr) 56px;column-gap:14px} .map svg{grid-area:1/2/span 2;align-self:center;width:56px;height:56px;overflow:visible} path{fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke} .act{flex-wrap:wrap} .btn{flex:1 1 10rem;min-height:52px}`,
})
export class SessionsPage {
  readonly data = inject(Data); private readonly history = inject(History);
  readonly months = computed(() => { const out: { name: string; list: { s: { id: string; name: string }; day: string; about: string; shape: string | null }[] }[] = []; for (const { s, about, shape } of this.history.all()) { const name = upper(month.format(s.start)); if (out.at(-1)?.name !== name) out.push({ name, list: [] }); out.at(-1)!.list.push({ s, about, shape, day: upper(day.format(s.start)) }); } return out; });
}
