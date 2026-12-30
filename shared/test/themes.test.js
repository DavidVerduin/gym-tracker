import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { AUTO, themeOf, THEMES } from '../src/themes.js';

const rgb = (/** @type {string} */ h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lum = (/** @type {string} */ h) => rgb(h).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const ratio = (/** @type {string} */ a, /** @type {string} */ b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const hue = (/** @type {string} */ h) => { const [r, g, b] = rgb(h), max = Math.max(r, g, b), d = max - Math.min(r, g, b); return ((max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360; };
const apart = (/** @type {string} */ a, /** @type {string} */ b) => { const d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); };
const css = readFileSync(new URL('../../frontend/src/styles.css', import.meta.url), 'utf8'), fixed = (/** @type {string} */ n) => /** @type {RegExpExecArray} */ (new RegExp(`--${n}:(#[0-9a-f]{3,6})`).exec(css))[1].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3');

test('T07-C3 · en los seis temas todos los textos se leen bien', () => {
  assert.equal(THEMES.length, 6);
  for (const { id, vars: v, dark } of THEMES) {
    const ok = (/** @type {string} */ what, /** @type {string} */ a, /** @type {string} */ b, min = 4.5) => assert.ok(ratio(a, b) >= min, `${id}: ${what}, ${ratio(a, b).toFixed(2)}`);
    for (const c of Object.values(v)) assert.match(c, /^#[0-9a-f]{6}$/);
    for (const c of /** @type {const} */ (['text', 'muted', 'accent', 'bad', 'ok'])) for (const b of /** @type {const} */ (['bg', 'surface', 'raised'])) ok(`${c} sobre ${b}`, v[c], v[b]);
    ok('tinta sobre acento', v['accent-ink'], v.accent); ok('aviso de fallo', v.surface, v.bad); ok('aviso', v.bg, v.text);
    for (const c of ['on-dark', 'on-dark-muted', 'on-dark-bad']) for (const b of ['dark', 'dark-raised']) ok(`${c} sobre ${b}`, fixed(c), fixed(b));
    for (const c of /** @type {const} */ (['glow', 'done'])) { ok(`${c} sobre negro`, v[c], fixed('dark')); }
    assert.equal(lum(v.bg) < .2, dark); assert.ok(apart(v.glow, v.done) > 40 && apart(v.accent, v.ok) > 40, `${id}: lo terminado se confunde con lo que está a medias`);
  }
});
test('T21-C3 · en la barra de música los textos se leen sobre cualquier punto del fondo que deje ver', () => {
  const veil = (/** @type {boolean} */ dark) => parseInt(/** @type {RegExpExecArray} */ (new RegExp(`${dark ? ':root\\.dark\\{' : '\\n  '}--dark-veil:#000000([0-9a-f]{2})`).exec(css))[1], 16) / 255;
  for (const { id, dark, art, vars: v } of THEMES) for (const tone of [v.bg, ...art]) {
    const back = '#' + [1, 3, 5].map((i) => Math.round(parseInt(tone.slice(i, i + 2), 16) * (1 - veil(dark))).toString(16).padStart(2, '0')).join('');
    for (const c of ['on-dark', 'on-dark-muted', 'on-dark-bad']) assert.ok(ratio(fixed(c), back) >= 4.5, `${id}: ${c} sobre ${tone}, ${ratio(fixed(c), back).toFixed(2)}`);
  }
});
test('automático sigue al móvil, y un tema desconocido no deja la app sin colores', () => {
  assert.equal(themeOf(AUTO, true).id, 'noche'); assert.equal(themeOf(AUTO, false).id, 'menta'); assert.equal(themeOf('ciruela', false).id, 'ciruela'); assert.equal(themeOf('de otra versión', true).id, 'noche');
});
test('T19-C4 · cada tema tiene su fondo, y entre todos no pesan más de 200 KB', () => {
  const dir = new URL('../../frontend/public/fondo/', import.meta.url), files = readdirSync(dir); let total = 0;
  for (const { id, vars: v, art } of THEMES) {
    assert.ok(files.includes(`${id}.webp`), `falta el fondo de ${id}: scripts/fondo.sh`);
    for (const tone of art) for (const c of /** @type {const} */ (['text', 'muted', 'accent', 'bad', 'ok'])) assert.ok(ratio(v[c], tone) >= 4.5, `${id}: ${c} sobre ${tone}, ${ratio(v[c], tone).toFixed(2)}`);
  }
  for (const f of files) total += statSync(new URL(f, dir)).size; assert.ok(total <= 200 * 1024, `el fondo pesa ${Math.round(total / 1024)} KB`);
});
