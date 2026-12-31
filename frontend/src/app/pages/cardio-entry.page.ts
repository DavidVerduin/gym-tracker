import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { randomId, type Change } from '@shared/client/engine.js';
import { isCardio, isOutside, totals } from '@shared/src/cardio.js';
import { isReady, setsText } from '@shared/src/load.js';
import { endingAt, type When } from '@shared/src/past.js';
import { isPlan, rowsOf, type Row } from '@shared/src/plan.js';
import { planFor, whole } from '@shared/src/training.js';
import { spoken } from '@shared/src/when.js';
import { Data } from '../core/data';
import { Exercises } from '../core/exercises';
import { Run } from '../core/run';
import { Training, type View } from '../core/training';
import { Back } from '../ui/back';
import { CardioFields } from '../ui/cardio-fields';
import { WhenForm } from '../ui/when-form';

const KEEP = 'gym.cardio', HALF_DAY = 12 * 3_600_000;
/** Apuntar un cardio ya hecho sin abrir una sesión. Sale con lo de la última vez y se guarda como una sesión terminada, solo con él. */
@Component({
  selector: 'page-cardio-entry', imports: [Back, CardioFields, WhenForm], changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<header class="bar"><ui-back to="/cardio"/><h1>{{ x()?.name ?? 'Apuntar cardio' }}</h1></header>@if (c(); as c) { <main class="page">
    <details class="panel"><summary><span>{{ said() }}</span><span class="go">Cambiar</span></summary><when-form [when]="shown()" (moved)="when.set($event)"/></details>
    <section class="panel" aria-label="Lo que has hecho">@if (outside()) { <p>La ruta solo se graba con la app de Android. Aquí puedes apuntar lo que has hecho.</p> }<p class="muted">{{ last() ? 'Última vez: ' + last() : 'Es la primera vez que lo haces' }}</p><cardio-fields [c]="c" [rows]="c.rows" [all]="true" [past]="past()" [act]="act"/></section></main>
    <footer class="act"><button type="button" class="btn primary" [disabled]="!ready() || busy()" (click)="save()">{{ ready() ? 'Guardar' : 'Pon la distancia o el tiempo' }}</button></footer> }
    @else if (data.ready()) { <main class="page"><p class="muted">Este ejercicio no está en este dispositivo.</p></main> }`,
  styles: `h1{flex:1;min-width:0;overflow-wrap:anywhere} .panel{min-width:0} details.panel{display:block;padding:0 18px} details[open]{padding-bottom:18px} summary{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0 12px;min-height:52px;padding:6px 0;cursor:pointer;list-style:none;overflow-wrap:anywhere} summary::-webkit-details-marker{display:none} .go{color:var(--accent);font-weight:600} [open] .go{visibility:hidden}
    footer{position:sticky;bottom:0;width:100%;max-width:720px;margin:0 auto;padding:10px 16px calc(12px + var(--bottom));background:linear-gradient(transparent,var(--bg) 30%)} footer .btn{flex:1;min-height:56px}`,
})
export class CardioEntryPage {
  readonly data = inject(Data); private readonly t = inject(Training); private readonly exercises = inject(Exercises); private readonly router = inject(Router); private readonly form = viewChild(WhenForm); private readonly now = Date.now();
  readonly id = input.required<string>(); readonly busy = signal(false); readonly x = computed(() => { const x = this.exercises.get(this.id()); return x && isCardio(x.measure) ? x : null; });
  /** Al aire libre, y donde no se puede grabar. */ readonly outside = computed(() => isOutside(this.x()?.measure) && !this.run.can); private readonly run = inject(Run);
  readonly past = computed(() => this.t.past(this.id())); readonly last = computed(() => { const p = this.past()[0]; return p ? setsText(p.rows, this.x()!.measure) : ''; });
  /** Lo que se va a guardar. Empieza como la última vez, o como se dejó a medias. */
  private readonly plan = linkedSignal<string>(() => { const x = this.x(); return x ? this.kept() ?? planFor(this.past()[0], x.measure) : ''; });
  readonly c = computed<View | null>(() => { const x = this.x(), plan = this.plan(); return x && this.data.ready() ? this.t.view({ item: { id: 'nuevo', session: '', exercise: x.id, order: 0, plan }, rows: rowsOf({ plan }, []), done: 0 }) : null; });
  readonly ready = computed(() => { const c = this.c(); return !!c && c.rows.every((r) => isReady(r, c.x.measure)); });
  /** Cuándo fue, si se ha dicho. Si no, acaba de terminar. */
  readonly when = signal<When | null>(null); readonly shown = computed(() => this.when() ?? { start: this.now, end: this.now }); private ended() { return endingAt(this.when(), totals(this.c()?.rows.map((r) => r.legs) ?? []), Date.now()); }
  readonly said = computed(() => { const w = this.ended(); return this.when() ? spoken(w.start, w.end) : 'Hoy, recién hecho'; });

  /** Aún no hay nada guardado, así que los cambios se quedan en lo previsto. */
  readonly act = async (build: (c: View, rows: Row[]) => Change[]) => { const c = this.c(); if (!c) return; for (const x of build(c, c.rows)) if (x.do === 'edit' && typeof x.changes['plan'] === 'string') this.plan.set(x.changes['plan']); this.keep(this.plan()); };
  private keep(plan: string | null) { try { if (plan === null) localStorage.removeItem(KEEP); else localStorage.setItem(KEEP, JSON.stringify({ x: this.id(), plan, at: Date.now() })); } catch { /* sin sitio: solo se pierde al cerrar */ } }
  private kept() { try { const k = JSON.parse(localStorage.getItem(KEEP) ?? 'null'); return k?.x === this.id() && Date.now() - k.at < HALF_DAY && isPlan(k.plan) ? (k.plan as string) : null; } catch { return null; } }
  async save() {
    if (!this.form()!.check() || this.busy()) return; const id = randomId(), x = this.x()!; this.busy.set(true);
    const ok = await this.t.act(() => whole({ id, item: randomId(), name: x.name, exercise: x.id, plan: this.plan(), ...this.ended() })); this.busy.set(false); if (!ok) return;
    this.keep(null); void this.router.navigate(['/hecha', id], { replaceUrl: true });
  }
}
