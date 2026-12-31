/**
 * El mapa: de dónde sale, con qué colores se dibuja y qué piezas hay que guardar para verlo sin cobertura.
 * El dibujo lo hace la interfaz (`frontend/src/app/ui/route-map.ts`).
 */
/** @typedef {import('./themes.js').Theme} Theme */
/** `street`: calles. `aerial`: foto aérea. @typedef {'street' | 'aerial'} Base */
/** @typedef {{ base: Base, tilt: boolean }} View */
/** @typedef {{ z: number, x: number, y: number }} Tile */
/** @typedef {{ lat: number, lon: number }} Place */

/** `max`: hasta dónde hay detalle. `keep`: hasta dónde se guarda para verlo sin cobertura. `km`: a cuántos kilómetros a la redonda. `credit`: quién lo hace, que hay que enseñar siempre. */
export const MAPS = {
  street: { name: 'Calle', host: 'https://tiles.openfreemap.org', max: 14, keep: 14, km: 5, credit: '© OpenFreeMap © OpenMapTiles © OpenStreetMap', link: 'https://www.openstreetmap.org/copyright' },
  aerial: { name: 'Aérea', host: 'https://www.ign.es', max: 19, keep: 17, km: 3, credit: 'PNOA cedido por © Instituto Geográfico Nacional', link: 'https://pnoa.ign.es' },
};
export const HEIGHTS = { host: 'https://s3.amazonaws.com', credit: 'Alturas: Terrain Tiles de Mapzen' };
/** Los únicos sitios de fuera a los que se conecta la aplicación por los mapas. */
export const MAP_HOSTS = [MAPS.street.host, MAPS.aerial.host, HEIGHTS.host];
/** Topes al guardar una zona. Los pone OpenFreeMap para no recargar su servicio, y se respetan también con los demás. */
export const LIMITS = { tiles: 3000, bytes: 50_000_000, atOnce: 4 };

/** Dónde está la versión de hoy del mapa de calle: su dirección cambia cada semana. */
export const STREET_INDEX = `${MAPS.street.host}/planet`;
/** La dirección de una pieza. Solo lleva sus tres números. @param {Base} base @param {Tile} t @param {string} [street] la de hoy, según `STREET_INDEX` */
export const tileUrl = (base, { z, x, y }, street = '') => base === 'aerial'
  ? `${MAPS.aerial.host}/wmts/pnoa-ma?layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image%2Fjpeg&TileMatrix=${z}&TileCol=${x}&TileRow=${y}`
  : street.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y));
/** Una dirección como las que da `STREET_INDEX`, y de ese mismo sitio. @param {unknown} u @returns {u is string} */
export const isStreet = (u) => typeof u === 'string' && u.startsWith(`${MAPS.street.host}/`) && ['{z}', '{x}', '{y}'].every((k) => u.includes(k));
/** @param {{ z: number, x: number, y: number, pixels?: number }} t */
export const heightsUrl = ({ z, x, y }) => `${HEIGHTS.host}/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
/** @param {Base} base @param {Tile} t */
export const tileKey = (base, { z, x, y }) => `${base[0]}/${z}/${x}/${y}`;

const RAD = Math.PI / 180;
/** En qué pieza cae un sitio, con decimales. @param {Place} p @param {number} z */
export function tileAt({ lat, lon }, z) { const n = 2 ** z, s = Math.sin(Math.max(-85, Math.min(85, lat)) * RAD); return { x: ((((lon + 180) / 360) % 1) + 1) % 1 * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }; }
/** Metros que mide una pieza en ese sitio. @param {number} lat @param {number} z */
export const tileMetres = (lat, z) => (40_075_017 * Math.cos(lat * RAD)) / 2 ** z;

/** Las piezas que cubren una zona, de menos a más detalle y de dentro afuera: si hubiera que parar, falta lo de más lejos. @param {Base} base @param {Place} at @param {number} [km] @returns {Tile[]} */
export function zoneTiles(base, at, km = MAPS[base].km) {
  /** @type {Tile[]} */ const out = [];
  for (let z = 6; z <= MAPS[base].keep; z++) {
    const c = tileAt(at, z), r = (km * 1000) / tileMetres(at.lat, z), n = 2 ** z, level = /** @type {(Tile & { far: number })[]} */ ([]);
    for (let x = Math.floor(c.x - r); x <= Math.floor(c.x + r); x++) for (let y = Math.max(0, Math.floor(c.y - r)); y <= Math.min(n - 1, Math.floor(c.y + r)); y++) level.push({ z, x: ((x % n) + n) % n, y, far: Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) });
    out.push(...level.sort((a, b) => a.far - b.far).map(({ far: _, ...t }) => t));
  }
  return out.slice(0, LIMITS.tiles);
}

/** Hasta qué detalle se miran las alturas, y cuántas piezas como mucho: en una ruta muy larga se mira con menos detalle. */
const FINE = 13, MOST = 36;
/** Las piezas del mapa de alturas que hacen falta para una ruta. @param {Place[]} l @returns {{ z: number, tiles: Tile[] }} */
export function heightTiles(l) {
  for (let z = FINE; ; z--) { const n = 2 ** z, keys = new Set(l.map((p) => { const { x, y } = tileAt(p, z); return Math.floor(x) * n + Math.floor(y); })); if (keys.size <= MOST || z === 0) return { z, tiles: [...keys].map((k) => ({ z, x: Math.floor(k / n), y: k % n })) }; }
}
/** Metros de altura de un sitio en su pieza, a partir de los cuatro puntos que tiene alrededor. @param {ArrayLike<number>} rgba la imagen, cuatro números por punto @param {number} side su lado @param {Place} p @param {number} z */
export function heightIn(rgba, side, p, z) {
  const t = tileAt(p, z), clip = (/** @type {number} */ n) => Math.min(side - 1, Math.max(0, n)), x = clip((t.x % 1) * side - 0.5), y = clip((t.y % 1) * side - 0.5), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const one = (/** @type {number} */ a, /** @type {number} */ b) => { const k = 4 * (clip(b) * side + clip(a)); return rgba[k] * 256 + rgba[k + 1] + rgba[k + 2] / 256 - 32768; };
  return (one(i, j) * (1 - u) + one(i + 1, j) * u) * (1 - v) + (one(i, j + 1) * (1 - u) + one(i + 1, j + 1) * u) * v;
}

const rgb = (/** @type {string} */ h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Un color entre `a` y `b`. @param {string} a @param {string} b @param {number} k de 0 a 1 */
export const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; };

/** Los colores del mapa salen del tema, con algo de azul para el agua y de verde para los parques. @param {Theme} theme */
export function mapColors({ dark, vars: v }) {
  const land = dark ? mix(v.bg, v.surface, 0.35) : mix(v.bg, v.raised, 0.35);
  return {
    land, town: mix(land, v.raised, dark ? 0.35 : 0.5), water: mix(dark ? '#17496f' : '#a4d2f0', v.bg, 0.18), park: mix(dark ? '#1b4030' : '#c4e3bd', v.bg, 0.22), pitch: mix(dark ? '#25553d' : '#b0d9a9', v.bg, 0.2),
    building: mix(land, v.line, dark ? 0.4 : 0.55), edge: mix(land, v.line, dark ? 0.75 : 0.9), road: dark ? mix(v.raised, v.line, 0.55) : '#ffffff', major: dark ? mix(v.raised, v.line, 0.95) : '#ffffff', casing: dark ? mix(v.bg, '#000000', 0.25) : mix(v.line, v.muted, 0.18),
    path: mix(land, v.muted, dark ? 0.62 : 0.72), rail: mix(land, v.muted, 0.5), name: dark ? mix(v.text, v.muted, 0.35) : v.text, wet: dark ? '#a9d8fa' : '#0f4f7c', halo: land,
    // La ruta no sigue el acento: tiene que verse igual de bien con los seis temas y sobre la foto aérea.
    route: dark ? '#ff7a4d' : '#d1370f', routeEdge: dark ? '#10151c' : '#ffffff',
  };
}
/** Los colores del ritmo, de lo más lento a lo más rápido: un solo tono, de claro a oscuro. Son los mismos con cualquier tema y sobre la foto, con el borde oscuro para que lo claro se vea. */
export const TONE_ENDS = ['#ffd9b0', '#ff7a45', '#c22a08'], TONE_EDGE = '#15231e';
/** @param {number} k de 0 a 1 */
export const toneColor = (k) => (k < 0.5 ? mix(TONE_ENDS[0], TONE_ENDS[1], k * 2) : mix(TONE_ENDS[1], TONE_ENDS[2], k * 2 - 1));
/** Sobre la foto aérea no hay tema que valga. */
export const AERIAL_ROUTE = { route: '#ff6a3a', routeEdge: '#ffffff' };

const NONE = { type: 'FeatureCollection', features: [] };
/** Las calles anchas, según OpenStreetMap. */
const MAJOR = ['primary', 'secondary', 'trunk', 'motorway'];
/** Las fuentes que pone la ruta. Vacías hasta que la interfaz las rellena. */
export const OVERLAYS = /** @type {const} */ (['route', 'pick', 'marks', 'here']);
/** Grosor o tamaño según lo cerca que se mira. @param {...number} stops acercamiento y valor, por parejas */
const grow = (...stops) => ['interpolate', ['exponential', 1.5], ['zoom'], ...stops];
/** @param {string} name */
const NAME = ['coalesce', ['get', 'name:es'], ['get', 'name:latin'], ['get', 'name']];
const FONT = ['Semibold', 'Figtree Variable'];

/**
 * El mapa entero para MapLibre. Lleva a la vez las calles y la foto, y enseña una de las dos: así se cambia sin volver a empezar. Las letras son las de la aplicación, sin descargar otras.
 * Las piezas se piden a `gym://…`, que mira antes lo guardado en el dispositivo (`frontend/src/app/core/maps.ts`).
 * @param {Theme} theme @param {View} view
 */
export function mapStyle(theme, view) {
  const c = mapColors(theme), r = view.base === 'aerial' ? AERIAL_ROUTE : c, is = (/** @type {string} */ k, /** @type {string[]} */ ...l) => ['match', ['get', k], l, true, false];
  /** @param {string} id @param {string} from @param {string} type @param {object} paint @param {object} [more] */
  const street = (id, from, type, paint, more = {}) => ({ id: `s-${id}`, type, source: 'street', 'source-layer': from, paint, ...more });
  /** @param {string} id @param {string[]} cls @param {object} width @param {string} color @param {object} [paint] @param {number} [min] */
  const line = (id, cls, width, color, paint = {}, min = 5) => street(id, 'transportation', 'line', { 'line-color': color, 'line-width': width, ...paint }, { minzoom: min, filter: is('class', ...cls), layout: { 'line-cap': 'round', 'line-join': 'round' } });
  const name = (/** @type {string} */ id, /** @type {string} */ from, /** @type {object} */ layout, /** @type {object} */ more = {}, /** @type {string} */ color = c.name) => street(id, from, 'symbol', { 'text-color': color, 'text-halo-color': c.halo, 'text-halo-width': 1.6 }, { ...more, layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 12, ...layout } });
  const layers = [
    { id: 'land', type: 'background', paint: { 'background-color': c.land } },
    street('town', 'landuse', 'fill', { 'fill-color': c.town, 'fill-opacity': 0.7 }, { filter: is('class', 'residential', 'suburb', 'neighbourhood', 'commercial', 'retail', 'industrial') }),
    street('green', 'landcover', 'fill', { 'fill-color': c.park, 'fill-opacity': 0.85 }, { filter: is('class', 'grass', 'wood', 'farmland') }),
    street('park', 'landuse', 'fill', { 'fill-color': c.park }, { filter: is('class', 'park', 'cemetery', 'garden') }),
    street('pitch', 'landuse', 'fill', { 'fill-color': c.pitch }, { filter: is('class', 'pitch', 'track', 'stadium', 'playground') }),
    street('water', 'water', 'fill', { 'fill-color': c.water }, { filter: ['!=', ['get', 'brunnel'], 'tunnel'] }),
    street('river', 'waterway', 'line', { 'line-color': c.water, 'line-width': grow(9, 0.8, 14, 2, 19, 12) }, { layout: { 'line-cap': 'round' } }),
    street('building', 'building', 'fill', { 'fill-color': c.building, 'fill-outline-color': c.edge }, { minzoom: 13 }),
    line('rail', ['rail', 'transit'], grow(12, 0.6, 19, 3), c.rail, { 'line-dasharray': [4, 2] }, 11),
    line('minor-edge', ['minor', 'service', 'tertiary'], grow(12, 1.4, 15, 6, 19, 28), c.casing, {}, 12),
    line('major-edge', MAJOR, grow(8, 1.4, 15, 11, 19, 42), c.casing, {}, 8),
    line('path', ['path', 'pedestrian', 'track'], grow(13, 0.9, 16, 2.4, 19, 7), c.path, { 'line-dasharray': [1.6, 1.3] }, 13),
    line('minor', ['minor', 'service', 'tertiary'], grow(12, 0.7, 15, 4.4, 19, 24), c.road, {}, 12),
    line('major', MAJOR, grow(6, 0.8, 15, 8.5, 19, 37), c.major, {}, 6),
    { id: 'a-photo', type: 'raster', source: 'aerial', paint: { 'raster-fade-duration': 150 } },
    { id: 'gap', type: 'line', source: 'route', filter: ['==', ['get', 'via'], 'gap'], layout: { 'line-cap': 'butt' }, paint: { 'line-color': r.route, 'line-width': 3, 'line-dasharray': [1.5, 1.5], 'line-opacity': 0.85 } },
    { id: 'route-edge', type: 'line', source: 'route', filter: ['!=', ['get', 'via'], 'gap'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['case', ['has', 'color'], TONE_EDGE, r.routeEdge], 'line-width': grow(11, 5, 15, 9, 19, 15) } },
    { id: 'route', type: 'line', source: 'route', filter: ['!=', ['get', 'via'], 'gap'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['coalesce', ['get', 'color'], r.route], 'line-width': grow(11, 3, 15, 5.5, 19, 10) } },
    { id: 'pick-edge', type: 'line', source: 'pick', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': r.routeEdge, 'line-width': grow(11, 8, 15, 13, 19, 20) } },
    { id: 'pick', type: 'line', source: 'pick', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': r.route, 'line-width': grow(11, 5, 15, 9, 19, 15) } },
    street('blocks', 'building', 'fill-extrusion', { 'fill-extrusion-color': mix(c.building, c.edge, 0.35), 'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6], 'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], 'fill-extrusion-opacity': 0.72 }, { minzoom: 14 }),
    name('street-name', 'transportation_name', { 'symbol-placement': 'line', 'symbol-spacing': 320, 'text-size': grow(13, 10.5, 18, 15), 'text-max-angle': 32 }, { minzoom: 13 }),
    name('river-name', 'waterway', { 'symbol-placement': 'line', 'text-size': 11.5 }, { minzoom: 13 }, c.wet),
    name('water-name', 'water_name', { 'text-size': 12, 'text-max-width': 7 }, { minzoom: 11 }, c.wet),
    name('peak', 'mountain_peak', { 'text-field': ['concat', NAME, ['case', ['has', 'ele'], ['concat', '\n', ['to-string', ['get', 'ele']], ' m'], '']], 'text-size': 11.5 }, { minzoom: 11 }),
    name('place', 'place', { 'text-size': ['match', ['get', 'class'], 'city', 17, 'town', 15, 12.5], 'text-max-width': 8 }, { filter: is('class', 'city', 'town', 'village', 'suburb', 'quarter', 'neighbourhood', 'hamlet') }),
    { id: 'marks', type: 'circle', source: 'marks', filter: ['has', 'text'], paint: { 'circle-radius': 11, 'circle-color': '#ffffff', 'circle-stroke-color': '#15231e', 'circle-stroke-width': 1.5 } },
    { id: 'mark-text', type: 'symbol', source: 'marks', filter: ['has', 'text'], layout: { 'text-field': ['get', 'text'], 'text-font': ['Bold', 'Figtree Variable'], 'text-size': 12.5, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#15231e' } },
    { id: 'ends', type: 'circle', source: 'marks', filter: ['has', 'end'], paint: { 'circle-radius': 6.5, 'circle-color': ['match', ['get', 'end'], 'start', '#ffffff', '#15231e'], 'circle-stroke-color': ['match', ['get', 'end'], 'start', '#15231e', '#ffffff'], 'circle-stroke-width': 3 } },
    { id: 'here-around', type: 'circle', source: 'here', paint: { 'circle-radius': 21, 'circle-color': r.route, 'circle-opacity': 0.24, 'circle-pitch-alignment': 'map' } },
    { id: 'here', type: 'circle', source: 'here', paint: { 'circle-radius': 8.5, 'circle-color': r.route, 'circle-stroke-color': '#ffffff', 'circle-stroke-width': 3 } },
  ].map((l) => ({ ...l, layout: { ...(/** @type {{ layout?: object }} */ (l).layout), visibility: shown(l.id, view) ? 'visible' : 'none' } }));
  return {
    version: 8, name: 'Ogagym', transition: { duration: 0, delay: 0 }, layers,
    sources: { street: { type: 'vector', tiles: ['gym://street/{z}/{x}/{y}'], minzoom: 0, maxzoom: MAPS.street.max }, aerial: { type: 'raster', tiles: ['gym://aerial/{z}/{x}/{y}'], tileSize: 256, minzoom: 4, maxzoom: MAPS.aerial.max }, ...Object.fromEntries(OVERLAYS.map((k) => [k, { type: 'geojson', data: NONE }])) },
  };
}
/** Si una capa se ve con esta vista. Lo que no se ve tampoco se descarga. @param {string} id @param {View} view */
export const shown = (id, { base, tilt }) => (id === 's-blocks' ? base === 'street' && tilt : id.startsWith('s-') ? base === 'street' : id.startsWith('a-') ? base === 'aerial' : true);

/** La misma longitud, contada desde `from` sin dar la vuelta al mundo. @param {number} from @param {number} lon */
const beside = (from, lon) => lon + 360 * Math.round((from - lon) / 360);
/** @typedef {import('./route.js').Spot} Spot */
/** Una línea del mapa. @typedef {{ type: 'Feature', properties: Record<string, string>, geometry: { type: 'LineString', coordinates: [number, number][] } }} Line */
/**
 * La ruta en líneas: seguidas donde hay señal, aparte los huecos y nada en las pausas. Con `colors`, una por cada color seguido.
 * @param {Spot[]} spots @param {(string | undefined)[] | null} [colors] el de cada paso, desde el punto anterior @param {Place | null} [tail] dónde se está ahora, por delante del último punto @returns {Line[]}
 */
export function routeLines(spots, colors, tail) {
  /** @type {Line[]} */ const out = []; let line = /** @type {[number, number][]} */ ([]), color = /** @type {string | undefined} */ (undefined), at = /** @type {[number, number] | null} */ (null);
  const end = () => { if (line.length > 1) out.push({ type: 'Feature', properties: color ? { color } : {}, geometry: { type: 'LineString', coordinates: line } }); };
  // Al cruzar el meridiano 180 la longitud cambia de signo: se sigue contando, para no dar la vuelta al mundo.
  const point = (/** @type {Place} */ p) => /** @type {[number, number]} */ ([at ? beside(at[0], p.lon) : p.lon, p.lat]);
  spots.forEach((s, i) => {
    const p = point(s), c = colors?.[i];
    if (!i || s.via) { end(); if (s.via === 'gap' && at) out.push({ type: 'Feature', properties: { via: 'gap' }, geometry: { type: 'LineString', coordinates: [at, p] } }); line = [p]; color = undefined; }
    else { if (line.length > 1 && c !== color) { const last = line[line.length - 1]; end(); line = [last]; } color = c; line.push(p); }
    at = p;
  });
  if (tail && spots.length) line.push(point(tail)); end(); return out;
}
/** El rectángulo que ocupa: oeste, sur, este y norte. @param {Place[]} l @returns {[number, number, number, number] | null} */
export function bounds(l) {
  if (!l.length) return null; let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity; const from = l[0].lon;
  for (const p of l) { const x = beside(from, p.lon); if (x < w) w = x; if (x > e) e = x; if (p.lat < s) s = p.lat; if (p.lat > n) n = p.lat; } return [w, s, e, n];
}
/** Hacia dónde se va de `a` a `b`, en grados desde el norte. @param {Place} a @param {Place} b */
export const heading = (a, b) => ((Math.atan2((b.lon - a.lon) * Math.cos(a.lat * RAD), b.lat - a.lat) / RAD) + 360) % 360;
