// @ts-check
/**
 * La animación de inicio: una mancuerna cerrada que se abre con OGAGYM como barra, gira, y cada disco crece hasta convertirse en una pieza de la aplicación. Los dibujos y la primera parte, en `inicio.css`.
 * Va aparte de la aplicación y se pinta antes de que cargue. Nunca la hace esperar: está encima sin recibir toques, el primero la quita, y si algo falla se va sola.
 */
(() => {
  const KEY = 'gym.inicio', w = /** @type {any} */ (window); let seen = false;
  /** Si ya ha salido en esta apertura, y cómo acabó: con el móvil no hay otra forma de saberlo, porque no deja nada más. */
  const note = (/** @type {string} */ how) => { try { sessionStorage.setItem(KEY, how); } catch { /* sin almacén sale siempre */ } };
  try { seen = !!sessionStorage.getItem(KEY); } catch { /* igual */ }
  if (!seen) note('no');
  // En la APK, `fresh` es falso si Android había cerrado la aplicación y se está volviendo a ella.
  if (seen || w.OgagymStart?.fresh() === false || matchMedia('(prefers-reduced-motion:reduce)').matches) return;

  /** Las letras, de la fuente de los títulos (Bricolage Grotesque 800, licencia OFL) y con la mayúscula a 100 de alto: [ancho, hueco con la siguiente, trazo]. */
  const G = 'M43.2 102.1Q30.8 102.1 21 96.4Q11.3 90.6 5.6 79.3Q0 68 0 51.1Q0 38.8 3.3 29Q6.5 19.1 12.9 12.2Q19.4 5.3 28.8 1.6Q38.2-2.1 50.6-2.1Q60.2-2.1 67.9.1Q75.5 2.3 81 6.4Q86.5 10.4 89.5 16.1Q92.4 21.7 92.4 28.7L69.4 35.3Q69.3 29.5 66.7 25.6Q64.1 21.8 59.6 19.7Q55.2 17.7 49.6 17.7Q41.9 17.7 36.6 21.2Q31.2 24.8 28.4 32Q25.6 39.2 25.6 50.1Q25.6 58.2 27.2 64.3Q28.8 70.5 31.9 74.6Q35.1 78.7 39.8 80.7Q44.4 82.8 50.7 82.8Q57 82.8 61.5 80.8Q66.1 78.8 68.7 74.8Q71.4 70.8 71.5 64.7H54.1V47.4H95.4V100H78.9L78.5 74.7H75.7Q73.4 83.6 69.3 89.7Q65.3 95.8 58.9 99Q52.5 102.1 43.2 102.1Z';
  const LETTERS = /** @type {[number, number, string][]} */ ([
    [95.9, 10, 'M47.6 102.1Q36.7 102.1 27.9 98.8Q19.2 95.5 13 88.9Q6.7 82.4 3.4 72.8Q0 63.2 0 50.5Q0 32.6 6.3 21Q12.6 9.4 23.6 3.6Q34.5-2.1 48.5-2.1Q59.2-2.1 67.9 1.2Q76.7 4.5 82.9 11Q89.1 17.6 92.5 27.3Q95.9 37.1 95.9 49.8Q95.9 63 92.3 72.8Q88.8 82.6 82.4 89.1Q76 95.6 67.2 98.9Q58.3 102.1 47.6 102.1ZM48.3 82.9Q55.7 82.9 60.7 79.2Q65.6 75.5 68.2 68.5Q70.8 61.5 70.8 51.3Q70.8 40.5 68.1 33Q65.5 25.6 60.3 21.7Q55.2 17.9 47.7 17.9Q40.5 17.9 35.5 21.6Q30.4 25.3 27.7 32.4Q25.1 39.6 25.1 50.1Q25.1 58 26.6 64.1Q28.2 70.3 31.1 74.4Q34 78.5 38.4 80.7Q42.8 82.9 48.3 82.9Z'],
    [95.4, 4, G], [103.1, 5, 'M0 100 33.9 0H69.2L103.1 100H76.4L52.7 19.2H50.5L26.6 100ZM20 81.4V64.9H86.6V81.4Z'], [95.4, 4, G],
    [98, 8, 'M36.9 100V68.9L0 0H29.4L48.7 47H49.6L68.9 0H98L61.4 68.6V100Z'], [122.3, 0, 'M0 100V0H36.6L61.9 71.8H62.6L87.4 0H122.3V100H99.2L100.5 24.8H98.9L70.7 100H50.6L23 24.8H21.4L22.7 100Z'],
  ]);
  const SIZE = 0.243, all = LETTERS.reduce((a, [wide, gap]) => a + wide + gap, 0); let x = -all / 2;
  const word = LETTERS.map(([wide, gap, d], i) => { const at = (x + wide / 2) * SIZE; x += wide + gap; return `<svg viewBox="-3 -5 ${wide + 6} 110" width="${(wide + 6) * SIZE}" height="${110 * SIZE}" style="--x:${at.toFixed(1)}px;--i:${i}"><path d="${d}"/></svg>`; }).join('');
  /** Los discos: [lado, cuál, del centro a su sitio con la mancuerna abierta, alto]. El último se pinta encima. */
  const DISCS = /** @type {[string, string, number, number][]} */ ([['left', 'new', -97, 148], ['left', 'big', -125, 150], ['left', 'small', -153, 88], ['right', 'new', 97, 148], ['right', 'big', 125, 150], ['right', 'small', 153, 88]]);
  const box = document.createElement('div'); box.id = 'inicio'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<div class="stage"></div><div class="rig"><div class="word">${word}</div>${DISCS.map(([side, k]) => `<i class="${side} ${k}"><b></b></i>`).join('')}</div>`;
  document.body.append(box); note('empezada');

  const running = /** @type {Animation[]} */ ([]), ears = new AbortController(), { signal } = ears, one = (/** @type {string} */ s) => /** @type {HTMLElement} */ (box.querySelector(s));
  const move = (/** @type {Element} */ e, /** @type {PropertyIndexedKeyframes} */ frames, /** @type {KeyframeAnimationOptions} */ o) => { running.push(e.animate(frames, { fill: 'both', ...o })); };
  /** Se acabó: no queda nada de la animación en la página. */
  function end(how = 'entera') { note(how); ears.abort(); clearTimeout(late); for (const a of running) a.cancel(); box.remove(); }
  /** Alguien quiere usar ya la aplicación: su toque ha llegado a ella, y lo que queda de la animación se aparta. Con dos avisos para quitarla, por si el navegador se salta uno. */
  function leave() {
    ears.abort(); clearTimeout(late); const away = () => { if (box.isConnected) end('apartada'); }; setTimeout(away, 250);
    try { for (const a of running) a.finish(); box.animate({ opacity: [1, 0] }, 120).onfinish = away; box.style.opacity = '0'; } catch { away(); }
  }

  /** Gira 90° en sentido horario. Tumbados, los discos de un lado crecen hasta ser lo de arriba de la aplicación, y los del otro, lo de abajo; la palabra deja paso a lo de en medio. */
  function share() {
    const W = innerWidth, H = innerHeight, all = (/** @type {string} */ s) => [...document.querySelectorAll(s)];
    const [head] = all('ui-clock .ctl, app-root .bar'), [foot] = all('ui-music section, ui-nav:not(.inline)'), low = foot?.getBoundingClientRect().top ?? H;
    const cards = all('main session-card, main .panel, main .btn').filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.top >= 0 && (low - b.top) > b.height / 2 && !e.parentElement?.closest('.panel'); });
    // De fuera adentro: el disco pequeño es la pieza del extremo y los grandes, las dos pastillas siguientes. Si solo hay una es para el de dentro, y el otro se queda detrás del pequeño: así no se cruzan.
    const pair = (/** @type {Element[]} */ l) => (l.length > 1 ? l : [undefined, l[0]]), up = [head, ...pair(cards.splice(0, 2))], down = [foot, ...pair(cards.splice(-2).reverse())], used = new Set([...up, ...down]);
    const turn = { offset: [0, 0.18, 1], easing: ['ease-out', 'cubic-bezier(.6,0,.2,1)'] };
    move(one('.rig'), { rotate: ['0deg', '-7deg', '90deg'], ...turn }, { duration: 500 });
    DISCS.forEach(([side, k, x, tall], n) => {
      const e = /** @type {HTMLElement} */ (box.querySelectorAll('i')[n]), i = 2 - (n % 3), to = (side === 'left' ? up : down), goal = to[i] ?? to[0], r = goal?.getBoundingClientRect() ?? new DOMRect(0, side === 'left' ? 0 : H, W, 0), high = Math.min(r.bottom, goal === foot ? H : low) - r.top, late = i * 35;
      // Girada, lo que era el largo de la mancuerna es ahora el alto de la pantalla.
      const at = [r.top + high / 2 - H / 2, W / 2 - (r.left + r.width / 2)], color = goal && [goal, ...goal.querySelectorAll('*')].map((c) => getComputedStyle(c).backgroundColor).find((c) => !/^rgba|\/|transparent/.test(c));
      e.style.setProperty('--tint', color ?? 'transparent');
      move(e, { translate: [`${x}px 0px`, `${x * 0.94}px 0px`, `${at[0]}px ${at[1]}px`], offset: [0, 0.16, 1], easing: ['ease-out', 'cubic-bezier(.7,0,.2,1)'] }, { duration: 600 + late });
      move(e, { scale: ['1 1', `${high / 24} ${r.width / tall}`], easing: 'cubic-bezier(.5,0,.15,1)' }, { duration: 330, delay: 260 + late });
      move(/** @type {Element} */ (e.firstChild), { opacity: [0, 1] }, { duration: 190, delay: 400 + late });
      // La pieza de verdad aparece debajo cuando el disco ya la tapa entera, y el disco se deshace sobre ella.
      if (to[i]) move(/** @type {Element} */ (goal), { opacity: [0, 0] }, { duration: 585 + late, fill: 'backwards' });
      move(e, { opacity: [1, 0], easing: 'ease-out' }, { duration: 210, delay: 590 + late });
    });
    for (const l of box.querySelectorAll('svg')) { const x = parseFloat(l.style.getPropertyValue('--x')); move(l, { translate: [x, x * 0.94, x * 2.2].map((v) => `calc(${v}px - 50%) -50%`), ...turn }, { duration: 560 }); }
    move(one('.word'), { opacity: [1, 0] }, { duration: 190, delay: 230 }); move(one('.stage'), { opacity: [1, 0], easing: 'ease-in-out' }, { duration: 300, delay: 220 });
    const come = (/** @type {string} */ s, /** @type {string} */ from, /** @type {number} */ delay) => all(s).filter((e) => e.getBoundingClientRect().top < H && ![...used].some((u) => u && e.contains(u))).slice(0, 9).forEach((e, i) => move(e, { opacity: [0, 1], translate: [from, '0 0'] }, { duration: 380, delay: delay + i * 40, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    come('ui-clock .time', '0 -22px', 260); come('main > :not(ul, ui-start), main > ul > li, ui-start > *', '0 18px', 380);
    Promise.allSettled(running.map((a) => a.finished)).then(() => { if (!signal.aborted) end(); });
  }

  // El reparto espera a dos cosas: que la mancuerna esté abierta y que la aplicación haya pintado su pantalla. Si tarda, no la espera más.
  let wait = 2; const go = () => { if (signal.aborted || wait < 0) return; wait = -1; clearTimeout(late); late = setTimeout(end, 1500, 'tarde'); /* si el navegador las deja a medias */ try { share(); } catch (e) { console.error('Animación de inicio:', e); end('fallo'); } }, step = () => { if (--wait === 0) go(); };
  let late = setTimeout(go, 2500); addEventListener('gym:lista', step, { once: true, signal }); one('.rig').addEventListener('animationend', (e) => { if (e.animationName === 'inicio-abierta') step(); }, { signal });
  for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, leave, { capture: true, passive: true, signal });
  document.addEventListener('visibilitychange', () => { if (document.hidden) end('oculta'); }, { signal });
})();
