import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AERIAL_ROUTE, bounds, heading, heightIn, heightTiles, heightsUrl, isStreet, LIMITS, MAP_HOSTS, mapColors, MAPS, mapStyle, mix, routeLines, shown, STREET_INDEX, tileAt, tileKey, tileMetres, tileUrl, TONE_ENDS, toneColor, zoneTiles } from '../src/map.js';
import { THEMES } from '../src/themes.js';

const lum = (/** @type {string} */ h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const ratio = (/** @type {string} */ a, /** @type {string} */ b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const PARK = { lat: 40.4153, lon: -3.6835 };

test('T34-C2 · en los seis temas la ruta y los nombres se distinguen de todo lo que tienen debajo', () => {
  for (const theme of THEMES) {
    const c = mapColors(theme), ok = (/** @type {string} */ what, /** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ min) => assert.ok(ratio(a, b) >= min, `${theme.id}: ${what}, ${ratio(a, b).toFixed(2)}`);
    for (const under of /** @type {const} */ (['land', 'town', 'water', 'park', 'pitch', 'building', 'road', 'major'])) ok(`ruta sobre ${under}`, c.route, c[under], 3);
    for (const under of /** @type {const} */ (['land', 'town', 'park', 'building', 'road'])) ok(`nombre sobre ${under}`, c.name, c[under], 4.5);
    ok('nombre y su borde', c.name, c.halo, 7); ok('nombre del agua', c.wet, c.halo, 4.5); ok('agua y suelo', c.water, c.land, 1.15); ok('camino y suelo', c.path, c.land, 1.9); ok('camino y parque', c.path, c.park, 1.5); ok('calle y su borde', c.road, c.casing, 1.3);
    ok('posición y su borde', c.route, '#ffffff', 2.4);
  }
  ok2('ruta y su borde en la foto', AERIAL_ROUTE.route, AERIAL_ROUTE.routeEdge, 2.6); function ok2(/** @type {string} */ w, /** @type {string} */ a, /** @type {string} */ b, /** @type {number} */ min) { assert.ok(ratio(a, b) >= min, `${w}: ${ratio(a, b).toFixed(2)}`); }
  assert.equal(mix('#000000', '#ffffff', 0.5), '#808080'); assert.equal(mix('#102030', '#ffffff', 0), '#102030');
});

test('T34-C2 · cada vista enseña lo suyo y siempre la ruta por encima', () => {
  const all = THEMES.flatMap((t) => /** @type {const} */ (['street', 'aerial']).flatMap((base) => [true, false].map((tilt) => ({ base, tilt, style: mapStyle(t, { base, tilt }) }))));
  for (const { base, tilt, style } of all) {
    const on = style.layers.filter((l) => l.layout.visibility === 'visible').map((l) => l.id), ids = style.layers.map((l) => l.id); assert.equal(new Set(ids).size, ids.length);
    assert.equal(on.includes('a-photo'), base === 'aerial'); assert.equal(on.some((i) => i.startsWith('s-')), base === 'street'); assert.equal(on.includes('s-blocks'), base === 'street' && tilt);
    for (const id of ['land', 'route-edge', 'route', 'gap', 'pick', 'marks', 'here']) assert.ok(on.includes(id), id); assert.ok(ids.indexOf('route') > ids.indexOf('a-photo') && ids.indexOf('route') > ids.indexOf('s-major'));
    for (const l of style.layers) assert.equal(l.layout.visibility === 'visible', shown(l.id, { base, tilt }));
    // Nada se pide fuera por su cuenta: ni letras ni dibujos, y las piezas pasan por lo guardado.
    assert.ok(!('glyphs' in style) && !('sprite' in style)); assert.ok(!/https?:/.test(JSON.stringify(style)));
  }
});

test('T34-C5 · una zona cabe en los topes del servicio y no deja huecos', () => {
  for (const base of /** @type {const} */ (['street', 'aerial'])) for (const at of [PARK, { lat: 28.1, lon: -15.4 }, { lat: 65, lon: 25 }, { lat: 0, lon: 179.99 }, { lat: -45, lon: -179.99 }]) {
    const l = zoneTiles(base, at), keys = new Set(l.map((t) => tileKey(base, t))); assert.equal(keys.size, l.length, 'sin repetir'); assert.ok(l.length <= LIMITS.tiles && l.length > 20, `${base}: ${l.length}`);
    if (Math.abs(at.lat) > 60) continue; // cerca de los polos hacen falta tantas que se queda en el tope
    const last = MAPS[base].keep, km = MAPS[base].km; assert.equal(Math.max(...l.map((t) => t.z)), last); assert.deepEqual([...new Set(l.map((t) => t.z))], Array.from({ length: last - 5 }, (_, i) => i + 6), 'todos los acercamientos, de menos a más');
    for (let a = 0; a < 360; a += 15) for (const m of [0, 0.5, 0.98]) for (const z of [8, last - 1, last]) {
      const p = { lat: at.lat + (Math.sin(a) * km * m) / 111.32, lon: at.lon + (Math.cos(a) * km * m) / (111.32 * Math.cos((at.lat * Math.PI) / 180)) }, { x, y } = tileAt(p, z); assert.ok(keys.has(tileKey(base, { z, x: Math.floor(x), y: Math.floor(y) })), `${base} ${z} a ${m * km} km`);
    }
    // Si hubiera que parar a mitad, lo de cerca ya está.
    const c = tileAt(at, last), far = l.filter((t) => t.z === last).map((t) => Math.hypot(Math.min(Math.abs(t.x + 0.5 - c.x), 2 ** last - Math.abs(t.x + 0.5 - c.x)), t.y + 0.5 - c.y)); assert.deepEqual(far.map((f) => +f.toFixed(6)), far.map((f) => +f.toFixed(6)).toSorted((a, b) => a - b));
  }
  assert.ok(zoneTiles('aerial', PARK, 40).length === LIMITS.tiles, 'una zona enorme se queda en el tope'); assert.ok(LIMITS.tiles <= 3000 && LIMITS.bytes <= 50_000_000 && LIMITS.atOnce <= 4);
  assert.ok(Math.abs(tileMetres(PARK.lat, 14) - 1862) < 10);
});

test('T34-C6 · las direcciones solo llevan los números de la pieza y son de los tres servicios', () => {
  const t = { z: 14, x: 8024, y: 6177 }, today = `${MAPS.street.host}/planet/20990101_000000_pt/{z}/{x}/{y}.pbf`; assert.ok(isStreet(today));
  const urls = [STREET_INDEX, tileUrl('street', t, today), tileUrl('aerial', t), heightsUrl(t)]; for (const u of urls) assert.ok(MAP_HOSTS.includes(new URL(u).origin), u); assert.equal(MAP_HOSTS.length, 3);
  assert.ok(urls[1].endsWith('/14/8024/6177.pbf')); assert.match(urls[2], /TileMatrix=14&TileCol=8024&TileRow=6177$/); assert.ok(urls[3].endsWith('/14/8024/6177.png'));
  // Si el índice del mapa de calle trajera una dirección de otro sitio, no se usa.
  for (const bad of ['https://otro.example/{z}/{x}/{y}.pbf', `${MAPS.street.host}.otro.example/{z}/{x}/{y}`, `${MAPS.street.host}/planet/hoy.pbf`, null, 7, undefined]) assert.equal(isStreet(bad), false);
});

test('T34-C4 · la ruta se dibuja seguida, con los huecos aparte y sin unir las pausas', () => {
  const s = (/** @type {number} */ lat, /** @type {number} */ lon, /** @type {'' | 'gap' | 'cut'} */ via = '') => ({ t: 0, d: 0, alt: 0, lat, lon, via }), l = [s(40, -3, 'cut'), s(40, -3.1), s(40, -3.2), s(40, -3.5, 'gap'), s(40, -3.6), s(41, -3.6, 'cut'), s(41, -3.7)], coords = (/** @type {ReturnType<typeof routeLines>} */ r) => r.map((x) => [x.properties.via ?? x.properties.color ?? '', x.geometry.coordinates.map((c) => +c[0].toFixed(6))]);
  assert.deepEqual(coords(routeLines(l)), [['', [-3, -3.1, -3.2]], ['gap', [-3.2, -3.5]], ['', [-3.5, -3.6]], ['', [-3.6, -3.7]]]);
  assert.deepEqual(coords(routeLines(l, null, { lat: 41, lon: -3.8 })).at(-1), ['', [-3.6, -3.7, -3.8]], 'llega hasta donde se está');
  assert.deepEqual(coords(routeLines(l, ['', 'a', 'a', '', 'b', '', 'a'])), [['a', [-3, -3.1, -3.2]], ['gap', [-3.2, -3.5]], ['b', [-3.5, -3.6]], ['a', [-3.6, -3.7]]]);
  assert.deepEqual(coords(routeLines(l.slice(0, 3), ['', 'a', 'b'])), [['a', [-3, -3.1]], ['b', [-3.1, -3.2]]], 'los colores se tocan');
  assert.deepEqual(routeLines([]), []); assert.deepEqual(routeLines([l[0]]), []); assert.deepEqual(routeLines([], null, l[0]), []);
  // Al cruzar el meridiano 180 no da la vuelta al mundo.
  const far = [s(0, 179.9, 'cut'), s(0, -179.9)]; assert.deepEqual(coords(routeLines(far)), [['', [179.9, 180.1]]]); assert.deepEqual(bounds(far)?.map((n) => +n.toFixed(6)), [179.9, 0, 180.1, 0]); assert.equal(bounds([]), null); assert.deepEqual(bounds(l), [-3.7, 40, -3, 41]);
  assert.equal(heading({ lat: 40, lon: -3 }, { lat: 41, lon: -3 }), 0); assert.equal(Math.round(heading({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })), 90); assert.equal(Math.round(heading({ lat: 0, lon: 0 }, { lat: -1, lon: -1 })), 225);
});

/** Una pieza del mapa de alturas donde la altura es la que se diga en cada punto. @param {(i: number, j: number) => number} f */
const heights = (f, side = 256) => { const out = new Uint8Array(side * side * 4).fill(255); for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) { const v = f(i, j) + 32768, k = 4 * (j * side + i); out[k] = Math.floor(v / 256); out[k + 1] = Math.floor(v % 256); out[k + 2] = Math.floor((v % 1) * 256); } return out; };

test('T36-C4 · la altura de un sitio sale de los puntos que tiene alrededor en el mapa', () => {
  const { z, tiles } = heightTiles([PARK]), [t] = tiles; assert.equal(tiles.length, 1); assert.ok(z >= 12 && z <= 14); const close = (/** @type {number} */ a, /** @type {number} */ b) => assert.ok(Math.abs(a - b) < 0.02, `${a} en vez de ${b}`);
  for (const m of [-420.5, 0, 657.25, 3718]) close(heightIn(heights(() => m), 256, PARK, z), m);
  // Una cuesta pareja se lee sin escalones, también entre dos puntos.
  const c = tileAt(PARK, z), i = (c.x - t.x) * 256 - 0.5, j = (c.y - t.y) * 256 - 0.5; close(heightIn(heights((x, y) => 600 + x / 2 - y / 4), 256, PARK, z), 600 + i / 2 - j / 4);
  // En el borde de la pieza no se sale de ella.
  const edge = { lat: PARK.lat, lon: (t.x / 2 ** z) * 360 - 180 + 1e-9 }; close(heightIn(heights((x) => 100 + x), 256, edge, z), 100);
});

test('T36-C4 · se piden las piezas justas, y en una ruta muy larga con menos detalle', () => {
  const walk = Array.from({ length: 900 }, (_, i) => ({ lat: PARK.lat + 0.01 * Math.sin(i / 143), lon: PARK.lon + 0.01 * Math.cos(i / 143) })), near = heightTiles(walk); assert.ok(near.tiles.length <= 4); assert.equal(new Set(near.tiles.map((t) => `${t.x}/${t.y}`)).size, near.tiles.length);
  for (const p of walk) { const { x, y } = tileAt(p, near.z); assert.ok(near.tiles.some((t) => t.x === Math.floor(x) && t.y === Math.floor(y))); }
  const far = heightTiles(Array.from({ length: 9000 }, (_, i) => ({ lat: 40 + i / 2000, lon: -3 }))); assert.ok(far.z < near.z && far.tiles.length <= 36, `${far.tiles.length} piezas`); assert.deepEqual(heightTiles([]).tiles, []);
});

test('T36-C2 · el color del ritmo va de claro a oscuro, sin repetirse', () => {
  const light = (/** @type {string} */ h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0), l = Array.from({ length: 9 }, (_, i) => toneColor(i / 8)); assert.deepEqual([l[0], l[4], l[8]], TONE_ENDS); for (let i = 1; i < 9; i++) assert.ok(light(l[i]) < light(l[i - 1]) - 5, `${l[i - 1]} y ${l[i]}`);
});
