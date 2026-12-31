import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { randomId, type Change } from '@shared/client/engine.js';
import { clock as mmss, distText, isCardio, isSteady, legsOf, totals, type Cardio } from '@shared/src/cardio.js';
import type { Exercise } from '@shared/src/exercises.js';
import { isReady, loadText, setsText } from '@shared/src/load.js';
import type { Done, Row } from '@shared/src/plan.js';
import { activeOf, add, begin, cardsOf, drop, endOf, isForgotten, isFull, joinOpen, logRoute, move, newRoute, nextOf, pastOf, planFor, record, setsOf, type Card, type Item, type Session, type Todo } from '@shared/src/training.js';
import { doneOf } from '@shared/src/progress.js';
import type { summary } from '@shared/src/route.js';
import { Data } from './data';
import { Exercises } from './exercises';
import { Stopwatch } from './stopwatch';
import { Toast } from './toast';

/** Cuándo empezó una sesión que ya pasó, y cuál es si ya existe. */
export interface Moment { id?: string; start: number }
/** Un ejercicio con lo que hace falta para enseñarlo. */
export interface View extends Card { x: Exercise; full: boolean; next: string; ready: boolean }
/** El ejercicio de siempre para cada forma de moverse al aire libre. */
export const OUTSIDE: Partial<Record<Cardio, string>> = { outdoor: 'c-running-outdoor', cycling: 'c-bicycling', skating: 'c-skating' };
const KEEP = 'gym.sigo', weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long' });
/** El nombre que lleva una sesión si no se le pone otro. */
export const nameOf = (start: number) => `Entrenamiento del ${weekday.format(start)}`;
/** El propio que aún no ha llegado a este dispositivo. */
const unknown = (id: string): Exercise => ({ id, name: 'Ejercicio', muscles: [], secondary: [], gear: '', measure: 'weight', photo: null, own: true, common: 0, archived: false });

/** «5 ejercicios: Press de banca, Remo, Curl…» */
export const listed = (names: string[], none = 'Sin ejercicios') => { const n = names.length; return n ? `${n === 1 ? '1 ejercicio' : `${n} ejercicios`}: ${names.slice(0, 3).join(', ')}${n > 3 ? '…' : ''}` : none; };
/** La siguiente serie por hacer, y cómo se dice que se ha apuntado. */
export const nextRow = (c?: View | null) => c?.rows.find((r) => !r.id) ?? null;
export const sayNext = (c?: View | null) => { const r = nextRow(c); return c && r ? `${c.x.name}${isCardio(c.x.measure) ? (isSteady(c.rows) ? '' : `, vuelta ${c.rows.indexOf(r) + 1}`) : `, serie ${c.rows.indexOf(r) + 1}`}: ${loadText(r, c.x.measure)}` : ''; };
const many = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
/** Cuánto lleva un ejercicio: «2 de 4 series», «2 de 4 vueltas · 40:00 · 7 km» o «De seguido». `plan`: solo lo previsto. */
export function counted({ rows, done, x }: Pick<View, 'rows' | 'done' | 'x'>, plan = false) {
  const one = isCardio(x.measure) ? 'vuelta' : 'serie'; if (one === 'vuelta' && isSteady(rows)) return !plan && done ? 'Hecho, de seguido' : 'De seguido';
  const t = one === 'vuelta' ? totals(rows.map((r) => r.legs)) : null; return [plan ? many(rows.length, one) : `${done} de ${many(rows.length, one)}`, t?.secs && !t.noSecs ? mmss(t.secs) : '', t?.dist && !t.noDist ? distText(t.dist, x.measure) : ''].filter(Boolean).join(' · ');
}

/** La sesión en marcha y lo que se puede hacer con ella. Cada cambio se guarda al momento y se puede deshacer. */
@Injectable({ providedIn: 'root' })
export class Training {
  private readonly data = inject(Data); private readonly exercises = inject(Exercises); private readonly toast = inject(Toast); private readonly clock = inject(Stopwatch);
  readonly sessions = this.data.list<Session>('session'); readonly items = this.data.list<Item>('item'); readonly sets = this.data.list<Done>('set');
  readonly active = computed(() => activeOf(this.sessions())); private readonly now = signal(Date.now());
  readonly cards = computed<View[]>(() => { const a = this.active(); return a ? this.cardsOf(a.id) : []; });
  readonly full = computed(() => this.cards().filter((c) => c.full).length);
  /** Lo que la lista tiene que enseñar lo primero tras apuntar: el ejercicio que se empieza o, al completarlo, el siguiente. Sin `id`, ya no queda ninguno. Es otro objeto cada vez: así se nota aunque se repita. */
  readonly shown = signal<{ id?: string } | null>(null);
  readonly series = computed(() => this.cards().reduce((a, c) => a + c.done, 0)); private readonly own = computed(() => { const ids = new Set(this.cards().map((c) => c.item.id)); return this.sets().filter((s) => ids.has(s.item)); });
  readonly lastAt = computed(() => Math.max(this.active()?.start ?? 0, ...this.own().map((s) => s.at)));
  /** «Sigo entrenando» vale hasta que pasen otras cuatro horas. */
  private readonly kept = signal(Number(localStorage.getItem(KEEP)) || 0); readonly forgotten = computed(() => { const a = this.active(); return !!a && isForgotten(a, this.own(), this.now()) && isForgotten({ ...a, start: this.kept() }, [], this.now()); });

  constructor() {
    const tick = () => this.now.set(Date.now()); setInterval(tick, 10_000); document.addEventListener('visibilitychange', tick);
    // Dos dispositivos han empezado la suya sin conexión: al juntarse los datos queda una.
    effect(() => { if (this.sessions().filter((s) => !s.end).length > 1) untracked(() => void this.act(() => joinOpen(this.sessions(), this.items(), this.sets()))); });
  }
  cardsOf(session: string) { return cardsOf(session, this.items(), this.sets()).map((c) => this.view(c)); }
  exercise(id: string) { return this.exercises.get(id) ?? unknown(id); }
  view(c: Card): View {
    const x = this.exercise(c.item.exercise), row = c.rows.find((r) => !r.id) ?? c.rows.at(-1)!;
    return { ...c, x, full: isFull(c), next: isCardio(x.measure) ? setsText(c.rows, x.measure) : loadText(row, x.measure), ready: isReady(row, x.measure) };
  }

  private last: Promise<unknown> = Promise.resolve();
  /** Guarda y, si se da un texto, lo dice y deja deshacerlo unos segundos; `undone` es lo que hay que hacer después de deshacerlo. Van en fila, y cada uno se calcula cuando le toca: dos toques seguidos no parten del mismo dato. */
  act(build: () => Change[], text?: string | (() => string), undone?: () => void) { const r = this.last.then(() => this.save(build, text, undone)); this.last = r; return r; }
  private async save(build: () => Change[], say?: string | (() => string), undone?: () => void) {
    try {
      await this.data.open(); // un toque nada más abrir espera a saber qué hay guardado
      const text = typeof say === 'function' ? say() : say, r = await this.data.run(build()); if (!r) return null;
      if (text) this.toast.show(text, false, { name: 'Deshacer', run: () => void this.toast.try(async () => { await this.data.undo(r.group); undone?.(); }) });
      return r;
    } catch (e: any) { this.toast.show(e?.message || 'No se ha podido guardar', true); return null; }
  }
  /** Un toque: la siguiente serie, con lo previsto. */
  one(id: string) { return this.mark(id, (c) => c.rows.filter((r) => r === nextRow(c)), () => sayNext(this.card(id))); }
  /** Da por hechas unas series. El ejercicio que se empieza pasa detrás del último terminado, y la lista va a él o, si ya está completo, al siguiente. */
  async mark(id: string, pick: (c: View) => Row[], text?: () => string) {
    let some = false, first = false, went = false;
    await this.act(() => { const c = this.card(id), l = c ? record(this.cards(), c, pick(c), Date.now()) : []; some = !!l.length; first = !c?.done; return l; }, text, () => { if (went) this.shown.set({ id }); });
    const c = some ? this.card(id) : null; went = !!c && (first || c.full); if (went) this.shown.set({ id: c!.full ? nextOf(this.cards(), id)?.item.id : id });
  }
  /** Apunta una ruta grabada en su ejercicio y, si ya no está, en uno nuevo. Repetirlo no la apunta dos veces. */
  async logRoute(item: string, set: string, kind: Cardio, r: ReturnType<typeof summary>) {
    await this.data.open(); if (this.sets().some((s) => s.id === set)) return true;
    return !!(await this.act(() => {
      const lap = { id: set, legs: legsOf(r), at: Date.now() }, i = this.items().find((x) => x.id === item), cards = i ? this.cardsOf(i.session) : [], c = cards.find((x) => x.item.id === item), done = c && logRoute(cards, c, lap); if (done) return done;
      const exercise = i?.exercise ?? OUTSIDE[kind] ?? OUTSIDE.outdoor!, a = this.active(), session = a?.id ?? randomId(), start = lap.at - r.secs * 1000;
      return [...(a ? [] : begin({ id: session, name: this.exercise(exercise).name, start, end: lap.at }, [])), ...newRoute({ session, item: randomId(), exercise, order: (this.cards().at(-1)?.item.order ?? -1) + 1 }, lap)];
    }, 'Ruta apuntada'));
  }
  move(from: number, by: number) { return this.act(() => move(this.cards(), from, from + by)); }
  /** Empieza una sesión, vacía o con unos ejercicios. `template`: la preparada de la que sale. */
  start(name = () => nameOf(Date.now()), todo: () => Todo[] = () => [], template?: string) {
    this.now.set(Date.now()); return this.act(() => (this.active() ? [] : begin({ id: randomId(), name: name(), start: Date.now(), template }, todo())));
  }
  /** Los ejercicios de otra sesión, con lo que se hizo la última vez en cada uno. */
  repeat(s: Session) { return this.start(() => s.name, () => this.again(s)); }
  /** Los ejercicios de una sesión para hacerlos otra vez. `of`: si es para apuntar otro día, en qué momento. */
  again(s: Session, of?: Moment): Todo[] { return this.cardsOf(s.id).map(({ item: { exercise, plan, rest }, x }) => ({ exercise, rest, plan: planFor(this.past(exercise, of)[0], x.measure, plan) })); }
  /** Cambia un ejercicio por otro parecido, con lo mismo previsto. `session`: si la sesión se llamaba como él, también se le cambia el nombre. */
  swap(id: string, exercise: string, session?: { id: string; name: string }) { return this.act(() => [{ do: 'edit', id, changes: { exercise } }, ...(session ? [{ do: 'edit' as const, id: session.id, changes: { name: session.name } }] : [])]); }
  add(x: Exercise) { return this.act(() => { const a = this.active(), l = this.cards(), p = this.past(x.id)[0]; return a ? add(a.id, [{ exercise: x.id, plan: planFor(p, x.measure), rest: p?.item.rest }], (l.at(-1)?.item.order ?? -1) + 1) : []; }, `${x.name}, añadido`); }
  drop(id: string) { const name = this.card(id)?.x.name; return this.act(() => { const c = this.card(id); return c ? drop([c]) : []; }, `${name}, quitado`); }
  /** Termina la sesión y devuelve cuál era. Si no se apuntó nada, no se guarda. */
  async finish() {
    await this.last; // un «+1» justo antes aún se está guardando: sin esperar, parecería que no hay nada apuntado
    const a = this.active(); if (!a) return null;
    this.toast.settle(); const empty = !this.series(), r = await this.act(() => (empty ? drop(this.cards(), a.id) : [{ do: 'edit', id: a.id, changes: { end: endOf(a, this.own(), Date.now()) } }]), empty ? 'No había nada apuntado: no se ha guardado' : '');
    if (r) this.clock.clear(); return r && !empty ? a.id : null;
  }
  reopen(id: string) { if (this.active()) { this.toast.show('Ya hay otra sesión en marcha', true); return null; } this.keep(); return this.act(() => [{ do: 'edit', id, changes: { end: null } }]); }
  keep() { this.now.set(Date.now()); this.kept.set(Date.now()); localStorage.setItem(KEEP, String(Date.now())); }
  /** Lo que se hizo en una sesión, en una línea. */
  about(id: string) { return listed(this.cardsOf(id).filter((c) => c.done).map((c) => c.x.name)); }
  card(id: string) { return this.cards().find((c) => c.item.id === id) ?? null; }
  /** Las series hechas de cada ejercicio de sesión. */ readonly by = computed(() => setsOf(this.sets())); /** Los ejercicios hechos alguna vez, del más reciente al más antiguo. */ readonly done = computed(() => doneOf(this.sessions(), this.items(), this.by()));
  /** Lo hecho de un ejercicio antes de la sesión en marcha o de otro momento, de lo más nuevo a lo más antiguo. */
  past(exercise: string, of?: Moment) { return pastOf(exercise, this.sessions(), this.items(), this.by(), of ? of.id : this.active()?.id, of?.start); }
}
