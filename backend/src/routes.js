import { Router } from 'express';
import { decodeRoute, MAX_ROUTE } from '../../shared/src/route.js';
import { ID } from '../../shared/src/schema.js';
import { need } from './lib/util.js';

/** Rutas por cuenta, contando las borradas. Una salida al día durante más de diez años. */
const MANY = 4000;
/** El último cambio de las rutas de una cuenta. Va en cada sincronización: así un dispositivo solo pregunta si hay algo nuevo. */
export const lastRoute = (db, user) => db.get('SELECT MAX(seq) m FROM routes WHERE user_id=?', user).m ?? 0;

/** Rutas grabadas. Cada cuenta ve solo las suyas: quien administra tampoco puede ver las de los demás. */
export function createRoutes({ db, many = MANY }) {
  const r = Router(), valid = (id) => need(ID.test(id), 'Identificador no válido');
  r.get('/routes', (req, res) => {
    const after = Number(req.query.after ?? 0); need(Number.isSafeInteger(after) && after >= 0, 'Cursor no válido');
    res.json({ routes: db.all('SELECT id, at, seq, body IS NULL gone FROM routes WHERE user_id=? AND seq>? ORDER BY seq', req.user.id, after).map((x) => ({ ...x, gone: !!x.gone })) });
  });
  r.get('/routes/:id', (req, res) => {
    valid(req.params.id); const x = db.get('SELECT body text, at, seq FROM routes WHERE user_id=? AND id=?', req.user.id, req.params.id);
    need(x?.text, 'No hay ruta', 404); res.json(x);
  });
  // Gana el cambio más reciente, aunque llegue antes. Repetir un envío no cambia nada.
  r.put('/routes/:id', (req, res) => {
    const { id } = req.params, { text, at } = req.body, user = req.user.id; valid(id);
    need(Number.isSafeInteger(at) && at > 0, 'Falta cuándo se cambió'); need(text === null || typeof text === 'string', 'Falta la ruta');
    need(text === null || text.length <= MAX_ROUTE, 'La ruta es demasiado grande', 413); need(text === null || decodeRoute(text), 'No es una ruta');
    res.json(db.tx(() => {
      const old = db.get('SELECT body, at, seq FROM routes WHERE user_id=? AND id=?', user, id); if (old && old.at >= at) return { seq: old.seq, stale: old.body !== text };
      need(old || db.get('SELECT COUNT(*) n FROM routes WHERE user_id=?', user).n < many, 'Hay demasiadas rutas', 413);
      const seq = lastRoute(db, user) + 1; db.run('INSERT INTO routes VALUES (?,?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET body=excluded.body, at=excluded.at, seq=excluded.seq', user, id, text, at, seq); return { seq, stale: false };
    }));
  });
  return r;
}
