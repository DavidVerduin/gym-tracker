// @ts-check
/** Los tutoriales: qué se señala en cada pantalla y qué se dice. Salen una vez y se pueden saltar. Aquí solo están los textos; los enseña `frontend/src/app/ui/tour.ts`. */

/**
 * `at`: lo que se señala, como selector de CSS; vale lo primero que esté a la vista, y si no hay nada ese paso no sale.
 * @typedef {{ at: string, title: string, text: string }} Step
 * `on`: las rutas de `app.ts` donde sale. `when`: lo que tiene que haber en la pantalla, para distinguir las que comparten ruta y para esperar a que haya algo que enseñar.
 * @typedef {{ id: string, on: string[], when?: string, steps: Step[] }} Tour
 */

/** De dos que valgan sale la primera: por eso lo que se abre encima de otra pantalla va antes. @type {Tour[]} */
export const TOURS = [
  { id: 'anadir', on: ['', 'preparar/:id', 'sesion/:id'], when: 'exercise-picker', steps: [
    { at: 'exercise-picker .tools input', title: 'Busca el ejercicio', text: 'Por nombre, músculo o material. Los que ya has hecho salen los primeros.' },
    { at: 'exercise-picker .bar .icon', title: '¿No está?', text: 'Crea el tuyo, con su foto si quieres.' },
  ] },
  { id: 'ficha', on: ['', 'preparar/:id', 'sesion/:id'], when: 'exercise-sheet', steps: [
    { at: 'exercise-sheet .chips', title: 'Elige qué cambias', text: 'Con «Todas», el ejercicio entero. Con un número, solo esa.' },
    { at: 'exercise-sheet ui-stepper', title: 'Pon lo que has hecho', text: 'Usa los botones, o toca la cifra y escríbela. Se guarda al momento.' },
    { at: 'exercise-sheet .h', title: 'Histórico', text: 'Lo que hiciste las últimas veces, sin salir de aquí.' },
  ] },
  { id: 'correr', on: [''], when: 'run-panel section', steps: [
    { at: 'run-panel .base', title: 'Tu ruta, en el mapa', text: 'Elige entre calles y foto aérea. Al empezar se va dibujando por donde pasas.' },
    { at: 'run-panel .gps', title: 'Espera al GPS', text: 'Empieza cuando esté listo, y el principio de la ruta saldrá bien.' },
    { at: 'ui-clock .ctl', title: 'Empezar y terminar', text: 'Graba también con el móvil bloqueado. «Terminar» sale al pausar.' },
    { at: 'run-panel .more', title: '¿Sin cobertura?', text: 'Guarda antes el mapa de la zona. Y si ya has ido, apúntalo a mano.' },
  ] },
  { id: 'sesion', on: [''], when: 'page-session session-card', steps: [
    { at: 'session-card', title: 'Apunta con un toque', text: '«+1» apunta una serie igual que la última vez. Toca el ejercicio para cambiar el peso o las repeticiones.' },
    { at: '.strip', title: 'Por dónde vas', text: 'Cada ejercicio es un tramo, que se llena con sus series. Con «Ordenar» los cambias de sitio.' },
    { at: 'ui-music section', title: 'Tu música', text: 'Pausa o cambia de canción sin salir de la sesión.' },
    { at: 'page-session .end .act', title: 'Añadir y terminar', text: 'Al final de la lista añades ejercicios o terminas la sesión.' },
  ] },
  { id: 'inicio', on: [''], when: 'ui-start h1', steps: [
    { at: 'ui-clock .ctl', title: 'El cronómetro', text: 'Arráncalo cuando quieras. Sigue contando aunque cambies de aplicación o bloquees el móvil.' },
    { at: 'ui-start section button, ui-start > .btn', title: 'Tu sesión', text: 'Empieza aquí. Las que prepares o ya hayas hecho salen en esta lista, a un toque.' },
    { at: 'ui-start [data-tour=fuera]', title: 'Fuera del gimnasio', text: 'Sal a correr, a andar o en bici y verás tu ruta en el mapa. Debajo apuntas lo que hiciste sin el móvil.' },
    { at: 'ui-nav nav', title: 'Lo demás', text: 'Prepara tus sesiones en casa, mira cómo progresas y cambia los ajustes.' },
  ] },
  { id: 'hecha', on: ['hecha/:id'], when: 'page-done dl', steps: [
    { at: 'page-done .field', title: 'Ponle nombre', text: 'Con él la encontrarás para repetirla otro día.' },
    { at: 'page-done .act a', title: '¿Algo está mal?', text: 'Con «Corregir» cambias lo apuntado, ahora o dentro de un mes.' },
  ] },
  { id: 'otro-dia', on: ['otro-dia'], steps: [
    { at: 'when-form .field', title: '¿Cuándo fue?', text: 'Pon el día y la hora. Si no sabes cuánto duró, déjalo en blanco.' },
    { at: 'page-other-day section .row, page-other-day .page > .btn', title: 'De dónde partir', text: 'De una preparada, de otra que ya hiciste o desde cero. Luego corriges lo que cambió.' },
  ] },
  { id: 'cardio', on: ['cardio'], steps: [
    { at: 'page-cardio [aria-labelledby=known] li button', title: 'Lo de siempre', text: 'Un toque, y sale relleno con lo de la última vez.' },
    { at: 'page-cardio .tools input', title: '¿Qué has hecho?', text: 'Busca la cinta, la bici o lo que uses. La próxima vez saldrá arriba.' },
  ] },
  { id: 'apuntar-cardio', on: ['cardio/:id'], when: 'cardio-fields', steps: [
    { at: 'cardio-fields .two', title: 'Cómo lo has hecho', text: 'De seguido o por intervalos. Cada forma pide lo suyo.' },
    { at: 'cardio-fields ui-stepper', title: 'Pon lo que sepas', text: 'Con la distancia y el tiempo, lo demás se calcula solo.' },
    { at: 'page-cardio-entry summary', title: '¿Fue otro día?', text: 'Aquí cambias la fecha y la hora.' },
  ] },
  { id: 'sesiones', on: ['sesiones'], steps: [
    { at: 'page-sessions li a', title: 'Lo que has hecho', text: 'Toca una sesión para verla, corregirla o borrarla.' },
    { at: 'page-sessions .act', title: '¿Falta alguna?', text: 'Apunta aquí la que hiciste sin el móvil.' },
  ] },
  { id: 'corregir', on: ['sesion/:id'], when: 'page-past session-card', steps: [
    { at: 'page-past session-card', title: 'Como en el gimnasio', text: '«+1» apunta una serie, y al tocar el ejercicio la cambias.' },
    { at: 'page-past footer', title: 'De una vez', text: '«Todo hecho» rellena todas las series. Luego cambia solo lo que fue distinto.' },
  ] },
  { id: 'preparar', on: ['preparar'], steps: [
    { at: 'page-plan [aria-labelledby=mine] > .btn', title: 'Prepara una sesión', text: 'Elige los ejercicios con calma, y en el gimnasio la empiezas con un toque.' },
    { at: 'page-plan [aria-labelledby=groups] > .btn', title: 'Junta las que repites', text: 'Con un grupo, como Empuje, Tirón y Pierna, sabrás cuál toca cada día.' },
    { at: 'page-plan a[href="/ejercicios"]', title: 'Todos los ejercicios', text: 'Míralos con calma, o crea los tuyos.' },
  ] },
  { id: 'preparar-una', on: ['preparar/:id'], when: 'page-prepare session-card', steps: [
    { at: 'page-prepare session-card', title: 'Series y pesos', text: 'Toca un ejercicio para decidir cuántas series harás y con cuánto peso.' },
    { at: 'week-muscles .both', title: 'Tu semana', text: 'Se colorean los músculos que trabajas. Al guardar, te avisa si falta alguno.' },
    { at: 'page-prepare footer', title: 'Para luego o para ahora', text: '«Listo» la guarda para otro día. «Empezar ahora» la abre ya.' },
  ] },
  { id: 'grupo', on: ['grupo/:id'], steps: [
    { at: 'page-program ui-stepper', title: 'Cuántas por semana', text: 'Así sabrás cuántas te quedan antes del lunes.' },
    { at: 'page-program [aria-labelledby=list] > .btn', title: 'En su orden', text: 'Añade las sesiones en el orden en que las haces. Al empezar sale primero la que toca.' },
  ] },
  { id: 'progreso', on: ['progreso'], steps: [
    { at: 'page-progress [aria-labelledby=goals] > .btn', title: 'Ponte una meta', text: 'Un peso, una marca o las sesiones de cada semana. Aquí verás cuánto te falta.' },
    { at: 'page-progress a[href="/analisis"]', title: 'Cómo van tus semanas', text: 'Cuántas series hace cada músculo y qué conviene mirar.' },
    { at: 'page-progress [aria-labelledby=mine] a', title: 'Cada ejercicio', text: 'Tócalo para ver su gráfica y tus mejores marcas.' },
  ] },
  { id: 'un-ejercicio', on: ['progreso/:id'], when: 'page-exercise .filters', steps: [
    { at: 'page-exercise [aria-labelledby=best] dl > div', title: 'Tus mejores marcas', text: 'Se ponen al día solas con lo que apuntas.' },
    { at: 'page-exercise .filters', title: 'Qué quieres mirar', text: 'Cambia aquí el dato y el periodo de la gráfica.' },
    { at: 'page-exercise line-chart', title: 'Sesión a sesión', text: 'Desliza el dedo por la gráfica para ver cada una.' },
  ] },
  { id: 'analisis', on: ['analisis'], steps: [
    { at: 'page-quality ui-stepper', title: 'Tu objetivo', text: 'Las series por músculo que quieres hacer cada semana. Cámbialo a tu medida.' },
    { at: 'page-quality #notes', title: 'Qué mirar', text: 'Lo que más llama la atención de tus semanas, y por qué.' },
    { at: 'page-quality .bars li', title: 'Músculo a músculo', text: 'La barra son tus series, y la línea, tu objetivo.' },
  ] },
  { id: 'ajustes', on: ['ajustes'], steps: [
    { at: 'page-settings .themes label', title: 'Tus colores', text: 'Elige un tema. «Automático» cambia de día y de noche.' },
    { at: 'page-settings a[href="/cuenta"]', title: 'Tu cuenta', text: 'Sin ella todo se queda en este dispositivo. Con ella lo tienes también en los demás.' },
    { at: 'page-settings [data-tour=otra-vez]', title: '¿Verlos otra vez?', text: 'Desde aquí puedes repetir los tutoriales.' },
  ] },
  { id: 'cuenta', on: ['cuenta'], steps: [
    { at: 'enter-form .two', title: 'Entra o crea la tuya', text: 'Para crearla hace falta una invitación de quien administra el servidor.' },
    { at: 'page-account [aria-labelledby=sync] .btn', title: 'Se sube solo', text: 'Cada cambio se guarda en tu cuenta en cuanto hay conexión. Este botón es por si tienes prisa.' },
    { at: 'page-account [aria-labelledby=devices] li', title: 'Tus dispositivos', text: 'Retira el acceso a los que ya no uses.' },
  ] },
  { id: 'cuentas', on: ['cuentas'], when: 'page-people form .btn', steps: [
    { at: 'page-people form .btn', title: 'Invita a alguien', text: 'Crea un enlace y un QR para que esa persona se haga su cuenta.' },
    { at: 'page-people [aria-labelledby=people] li', title: 'Quién entra', text: 'Con «Gestionar» cambias su nombre, la bloqueas o le das otra contraseña.' },
  ] },
  { id: 'invitacion', on: ['invitacion'], when: 'page-invite enter-form', steps: [
    { at: 'enter-form input[name=user]:not([readonly])', title: 'Elige tu usuario', text: 'Con él y tu contraseña entras en cualquier dispositivo. La invitación vale una sola vez.' },
    { at: 'enter-form input[name=password]', title: 'Y una contraseña', text: 'Larga y fácil de recordar: tres o cuatro palabras sueltas van muy bien.' },
  ] },
  { id: 'ejercicios', on: ['ejercicios'], steps: [
    { at: 'page-exercises .tools input', title: 'Busca', text: 'Por nombre, músculo o material. Toca uno para ver qué trabaja.' },
    { at: 'page-exercises .bar button', title: 'Crea el tuyo', text: 'Si falta alguno, añádelo con su foto.' },
  ] },
  { id: 'mapas', on: ['mapas'], when: 'page-maps .base', steps: [
    { at: 'page-maps .view i', title: 'Elige la zona', text: 'Mueve el mapa hasta que el centro quede donde sales a correr.' },
    { at: 'page-maps .page > .btn', title: 'Guárdala con wifi', text: 'Y la verás aunque allí no haya cobertura.' },
  ] },
  { id: 'ruta', on: ['ruta/:id'], when: 'page-route km-list', steps: [
    { at: 'page-route .key', title: 'El color es el ritmo', text: 'Así ves dónde ibas más rápido.' },
    { at: 'km-list li button', title: 'Cada kilómetro', text: 'Toca uno y se marca en el mapa.' },
    { at: 'alt-profile .plot', title: 'Subidas y bajadas', text: 'Desliza el dedo, y el mapa señala ese punto.' },
  ] },
];

/** Si una dirección es de una ruta de `app.ts`: «preparar/abc» es de «preparar/:id». @param {string} path Sin la barra del principio ni lo que va detrás de «?». @param {string} route */
export function fits(path, route) { const a = path.split('/'), b = route.split('/'); return a.length === b.length && b.every((x, i) => (x.startsWith(':') ? a[i] !== '' : x === a[i])); }
/** El tutorial de lo que se está viendo. @param {string} path @param {(at: string) => boolean} seen Si hay algo así a la vista. @returns {Tour | null} */
export const tourOf = (path, seen) => TOURS.find((t) => t.on.some((r) => fits(path, r)) && (!t.when || seen(t.when))) ?? null;

/** Los que ya han salido, guardados en el dispositivo: sus identificadores o, si no se quieren más, «*». @param {string | null} kept @param {string} id */
export const isOver = (kept, id) => (kept ?? '').split(' ').some((x) => x === '*' || x === id);
/** @param {string | null} kept @param {string} id @returns {string} */
export const over = (kept, id) => (isOver(kept, id) ? kept ?? '' : [kept, id].filter(Boolean).join(' '));

/**
 * Dónde va el bocadillo para no tapar lo que señala: debajo, encima o a un lado. Si no cabe en ninguno, donde menos tape.
 * @param {{ left: number, top: number, right: number, bottom: number }} hole @param {{ width: number, height: number }} tip @param {{ left: number, top: number, right: number, bottom: number }} view Lo que se puede usar de la pantalla. @param {number} [gap]
 */
export function place(hole, tip, view, gap = 12) {
  const { width: w, height: h } = tip, hold = (/** @type {number} */ x, /** @type {number} */ min, /** @type {number} */ max) => Math.max(min, Math.min(x, max));
  const under = view.bottom - hole.bottom - gap, over = hole.top - gap - view.top, left = hold((hole.left + hole.right - w) / 2, view.left, view.right - w), top = hold((hole.top + hole.bottom - h) / 2, view.top, view.bottom - h);
  if (under >= h) return { left, top: hole.bottom + gap }; if (over >= h) return { left, top: hole.top - gap - h };
  if (view.right - hole.right - gap >= w) return { left: hole.right + gap, top }; if (hole.left - gap - view.left >= w) return { left: hole.left - gap - w, top };
  return { left, top: under > over ? view.bottom - h : view.top };
}
