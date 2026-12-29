/**
 * Descarga las fotos del catálogo en la carpeta de datos del servidor. Se usa desde scripts/imagenes.sh.
 * Lo que ya está no se vuelve a pedir: si se corta, repetirlo sigue donde estaba.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CATALOG } from '../../shared/src/exercises.js';
import { loadConfig } from './config.js';
import { catalogDir, isJpeg } from './photos.js';

// Una versión fija: lo que cambien allí no altera lo que se descarga aquí.
const SOURCE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/a304abf2afcf2d2e89db658431f2a1ae52b5ebf1';
/** El identificador del catálogo a partir del original. */
export const catalogId = (id) => 'c-' + id.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export async function download({ dir, source = SOURCE, log = console.log, atOnce = 6, tries = 3, waitMs = 1000 }) {
  fs.mkdirSync(dir, { recursive: true });
  const ask = async (url) => {
    for (let i = 1; ; i++) {
      try { const r = await fetch(url, { signal: AbortSignal.timeout(30_000) }); if (r.ok) return Buffer.from(await r.arrayBuffer()); throw new Error(`responde ${r.status}`); }
      catch (e) { if (i >= tries) throw e; await new Promise((ok) => setTimeout(ok, waitMs * i)); }
    }
  };
  const wanted = new Set(CATALOG.map((x) => x.id)), all = JSON.parse((await ask(`${source}/dist/exercises.json`)).toString()).filter((x) => x.images.length && wanted.has(catalogId(x.id)));
  const todo = all.filter((x) => !fs.existsSync(path.join(dir, `${catalogId(x.id)}.jpg`))); let done = 0, failed = 0;
  log(`${all.length} fotos: ${all.length - todo.length} ya estaban, faltan ${todo.length}`);
  await Promise.all(Array.from({ length: atOnce }, async () => {
    for (let x = todo.shift(); x; x = todo.shift()) {
      const file = path.join(dir, `${catalogId(x.id)}.jpg`);
      // Primero con otro nombre: una foto a medias no debe parecer entera.
      try { const b = await ask(`${source}/exercises/${x.images[0]}`); if (!isJpeg(b)) throw new Error('no es una foto'); fs.writeFileSync(file + '.parte', b); fs.renameSync(file + '.parte', file); if (++done % 100 === 0) log(`${done} descargadas`); }
      catch (e) { failed++; if (failed <= 3) log(`${x.id}: ${e.message}`); }
    }
  }));
  log(failed ? `Faltan ${failed}. Repite la orden y seguirá donde estaba` : 'Están todas');
  return { total: all.length, done, failed };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) process.exitCode = (await download({ dir: catalogDir(loadConfig().dataDir) })).failed ? 1 : 0;
