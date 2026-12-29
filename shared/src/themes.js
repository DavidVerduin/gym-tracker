/** Los colores de la aplicación. La interfaz no usa ningún otro: así un tema nuevo no deja nada ilegible (lo comprueba `themes.test.js`). */
/** @typedef {'bg' | 'surface' | 'raised' | 'line' | 'text' | 'muted' | 'accent' | 'accent-ink' | 'bad' | 'ok' | 'figure' | 'glow' | 'done'} Color */
/** @typedef {{ id: string, name: string, dark: boolean, vars: Record<Color, string>, art: [string, string, string] }} Theme */

/** Fondo, tarjeta, relieve, línea, texto, texto tenue, acento, tinta sobre acento, fallo, terminado y cuerpo sin pintar. `glow` y `done` son el acento y el terminado cuando van sobre negro. */
const KEYS = /** @type {Color[]} */ (['bg', 'surface', 'raised', 'line', 'text', 'muted', 'accent', 'accent-ink', 'bad', 'ok', 'figure', 'glow', 'done']);
/** `art` son los tonos de la imagen de fondo, además de `bg`: el círculo de abajo, la mancha y la zona clara de arriba. Llegan hasta donde los textos se siguen leyendo; si cambian, hay que volver a generar la imagen (`frontend/scripts/fondo.mjs`). */
/** @type {(id: string, name: string, dark: boolean, v: string, art: string) => Theme} */
const T = (id, name, dark, v, art) => { const c = v.split(' '); return { id, name, dark, vars: /** @type {Record<Color, string>} */ (Object.fromEntries(KEYS.map((k, i) => [k, `#${c[i]}`]))), art: /** @type {[string, string, string]} */ (art.split(' ').map((x) => `#${x}`)) }; };

/** En los temas verdes lo terminado es dorado: en verde se confundiría con lo que está a medias. */
export const THEMES = [
  T('menta', 'Menta', false, 'f2f6f4 ffffff e4ece8 c3d1ca 15231e 4c5f57 1f6f5c ffffff b3391f 7d4e00 b9c9c1 5fd6a2 f5c565', 'e2f1ec caede3 dff0ec'),
  T('coral', 'Coral', false, 'fbf3f1 ffffff f5e4df dfc4bc 2a1714 6b4c46 b03a24 ffffff a8301a 1a6b3c dcc2ba ff9a85 7fdca0', 'faece9 fcded4 f8e9e1'),
  T('lavanda', 'Lavanda', false, 'f4f3fb ffffff e6e3f6 c9c4e4 1d1938 554d7b 5b45c9 ffffff a8323f 1a6640 c6c0e2 b9adff 7fdca0', 'ebe8fa dcd7fd e1e1f7'),
  T('noche', 'Noche', true, '10151c 1a212b 27313e 3d4b5c eaf0f6 a5b4c4 6cb8f5 06243b ff9a85 7fdca0 5b6a7b 6cb8f5 7fdca0', '193243 143c7c 253a55'),
  T('bosque', 'Bosque', true, '101a16 192720 25382f 3c5548 eaf5ee a3bbae 5fd6a2 05271a ffa08a f5c565 587265 5fd6a2 f5c565', '1b3730 0b4e32 204231'),
  T('ciruela', 'Ciruela', true, '1a1220 271b30 372743 554063 f5ecf9 c0abcb f08bc4 3a0a26 ff9f8f 86dca6 745c84 f08bc4 86dca6', '42244c 651d4f 4a284a'),
];
export const AUTO = 'auto';
/** El tema elegido. «Automático», o uno que esta versión no conoce, sigue al móvil: Menta de día y Noche de noche. @param {string} id @param {boolean} dark @returns {Theme} */
export const themeOf = (id, dark) => THEMES.find((t) => t.id === id) ?? /** @type {Theme} */ (THEMES.find((t) => t.id === (dark ? 'noche' : 'menta')));
