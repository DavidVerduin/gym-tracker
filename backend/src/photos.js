import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { ID, isCatalog } from '../../shared/src/schema.js';
import { need } from './lib/util.js';

const MAX = 1_000_000, MANY = 1000;
export const catalogDir = (dataDir) => path.join(dataDir, 'catalogo');
export const isJpeg = (b) => b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** Fotos de los ejercicios, solo con la sesión iniciada: las del catálogo pueden tener derechos y no se publican. */
export function createPhotos({ db, config, now = Date.now }) {
  const r = Router(), dir = catalogDir(config.dataDir);
  r.get('/photos/:id', (req, res) => {
    const { id } = req.params; need(ID.test(id), 'Identificador no válido');
    const file = path.join(dir, `${id}.jpg`), body = isCatalog(id) ? fs.existsSync(file) && fs.readFileSync(file) : db.get('SELECT body FROM photos WHERE user_id=? AND id=?', req.user.id, id)?.body;
    need(body, 'No hay foto', 404);
    res.set('Cache-Control', 'private, max-age=31536000, immutable').type('jpg').send(Buffer.from(body));
  });
  // Llega como texto porque la APK no puede enviar ficheros tal cual. Repetir el envío no cambia nada.
  r.put('/photos/:id', (req, res) => {
    const { id } = req.params; need(ID.test(id) && !isCatalog(id), 'Identificador no válido');
    need(typeof req.body.data === 'string', 'Falta la foto'); const body = Buffer.from(req.body.data, 'base64');
    need(isJpeg(body), 'La foto tiene que ser JPEG'); need(body.length <= MAX, 'La foto es demasiado grande', 413);
    need(db.get('SELECT COUNT(*) n FROM photos WHERE user_id=?', req.user.id).n < MANY, 'Hay demasiadas fotos', 413);
    db.run('INSERT INTO photos VALUES (?,?,?,?) ON CONFLICT DO NOTHING', req.user.id, id, body, now());
    res.json({ ok: true });
  });
  return r;
}
