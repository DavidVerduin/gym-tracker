/** El tiempo del cronómetro, dentro de la aplicación y en la notificación. */
import assert from 'node:assert/strict';
import { APP, screen, seconds, until } from './movil.mjs';

export const inApp = async (app) => seconds(await app.eval('document.querySelector("[role=timer]").getAttribute("aria-label")'));
/** En marcha, el tiempo justo cuando cambia, y la hora del móvil en ese instante. Entre dos lecturas no cuenta ni la parte del segundo que no se ve ni lo que tarde en contestar. */
export const onTick = async (app) => { const [label, read] = await app.eval('new Promise((ok) => { const c = document.querySelector("[role=timer]"), o = new MutationObserver(() => { o.disconnect(); ok([c.getAttribute("aria-label"), Date.now()]); }); o.observe(c, { attributeFilter: ["aria-label"] }); })'); return { at: seconds(label), read }; };
/** El tiempo que se lee en la notificación. */
export const inNotice = () => until('se lee el tiempo en la notificación', () => {
  const l = screen().filter((n) => n.from === 'com.android.systemui' || n.from === APP), i = l.findIndex((n) => /^Cronómetro en marcha$|· en pausa$/.test(n.text));
  if (i < 0) return null;
  const paused = /^([\d:]+) · en pausa$/.exec(l[i].text)?.[1], t = paused ?? l.slice(Math.max(0, i - 6), i + 7).find((n) => /^(\d+:)?\d\d:\d\d$/.test(n.text))?.text;
  return t ? { at: seconds(t), running: !paused, read: Date.now() } : null; // leer la pantalla tarda: se cuenta desde que se ha leído
});
export const near = (a, b, margin, what) => assert.ok(Math.abs(a - b) <= margin, `${what}: ${a} s y ${b} s`);
