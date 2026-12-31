// Tras construir: escribe sw.js con la lista de ficheros y una versión que cambia si cambia cualquiera de ellos.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../dist/frontend/browser');
const files = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => path.relative(root, path.join(f.parentPath, f.name)).replaceAll('\\', '/')).sort();
const hash = crypto.createHash('sha256');
for (const f of files) hash.update(f).update(fs.readFileSync(path.join(root, f)));
const src = fs.readFileSync(path.resolve(import.meta.dirname, '../src/sw.js'), 'utf8'); hash.update(src);
// El dibujante de mapas pesa más que todo lo demás junto y no hace falta para abrir: se guarda la primera vez que se usa.
const maps = files.filter((f) => f.startsWith('mapa/') || (f.endsWith('.js') && fs.readFileSync(path.join(root, f), 'utf8').includes('This_map_requires_WebGL')));
if (maps.length !== 2 || files.filter((f) => f.endsWith('.js')).some((f) => !maps.includes(f) && fs.statSync(path.join(root, f)).size > 900_000)) throw new Error(`No se sabe qué ficheros son del mapa: ${maps}`);
const name = (f) => (f === 'index.html' ? '/' : `/${f}`), list = files.filter((f) => !maps.includes(f)).map(name);
fs.writeFileSync(path.join(root, 'sw.js'), src.replace("'__VERSION__'", `'${hash.digest('hex').slice(0, 12)}'`).replace("['__FILES__']", JSON.stringify(list)).replace("['__MAPS__']", JSON.stringify(maps.map(name))));
console.log(`sw.js: ${list.length} ficheros, y ${maps.length} del mapa aparte`);
