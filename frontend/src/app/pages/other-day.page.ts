import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { suggested, type When } from '@shared/src/past.js';
import { recent, type Todo } from '@shared/src/training.js';
import { ago } from '@shared/src/when.js';
import { Data } from '../core/data';
import { History } from '../core/history';
import { Plans } from '../core/plans';
import { Training } from '../core/training';
import { Back } from '../ui/back';
import { Icon } from '../ui/icon';
import { WhenForm } from '../ui/when-form';

/** Apuntar una sesión que ya pasó: cuándo fue y de qué se parte. Después se apunta igual que la que está en marcha. */
@Component({
  selector: 'page-other-day', imports: [Back, Icon, WhenForm], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/"/><h1>Apuntar otro día</h1></header>@if (data.ready()) { <main class="page">
    <section class="panel" aria-labelledby="when"><h2 id="when">¿Cuándo fue?</h2><when-form [when]="when()" (moved)="when.set($event)"/></section>
    @if (plans.all().length) { <section aria-labelledby="ready"><h2 id="ready">Una preparada</h2>@for (x of plans.all(); track x.id) { <button type="button" class="panel row" (click)="go(x.name, x.id, todo(x.id))"><ui-icon name="list"/><span><b>{{ x.name }}</b><small>{{ plans.about(x.id) }}</small></span><ui-icon name="go"/></button> }</section> }
    @if (again().length) { <section aria-labelledby="again"><h2 id="again">Como otra que ya hiciste</h2>@for (s of again(); track s.id) { <button type="button" class="panel row" (click)="go(s.name, undefined, repeat(s))"><ui-icon name="calendar"/><span><b>{{ s.name }}</b><small>{{ last(s.start) }} · {{ t.about(s.id) }}</small></span><ui-icon name="go"/></button> }</section> }
    <button type="button" class="btn" [class.primary]="!plans.all().length && !again().length" (click)="go()"><ui-icon name="plus"/>Desde cero</button></main> }`,
  styles: `section:not(.panel){display:grid;gap:10px} button.panel{width:100%;border:0;text-align:left;padding:14px 18px} .btn{min-height:56px}`,
})
export class OtherDayPage {
  readonly data = inject(Data); readonly plans = inject(Plans); readonly t = inject(Training); private readonly history = inject(History); private readonly router = inject(Router); private readonly form = viewChild(WhenForm);
  readonly when = linkedSignal<boolean, When>({ source: this.data.ready, computation: () => suggested(this.t.sessions(), Date.now()) });
  readonly again = computed(() => recent(this.t.sessions().filter((s) => !this.plans.has(s.template)), 6));
  last(start: number) { return ago(start, Date.now()); }
  /** Cada ejercicio, con lo que se hizo la vez anterior a ese día. */
  todo(id: string) { return () => this.plans.todo(id, this.when()); } repeat(s: Parameters<Training['again']>[0]) { return () => this.t.again(s, this.when()); }
  async go(name?: string, template?: string, todo: () => Todo[] = () => []) { if (!this.form()!.check()) return; const id = await this.history.create(this.when(), todo, name, template); if (id) void this.router.navigate(['/sesion', id], { replaceUrl: true }); }
}
