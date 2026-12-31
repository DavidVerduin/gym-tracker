import { Router } from 'express';
import { DEVICE, deviceOf, MAX_AHEAD_MS, msOf } from '../../shared/src/hlc.js';
import { applyOp, MAX_GROUP, validateOp } from '../../shared/src/ops.js';
import { isCatalog, SCHEMA } from '../../shared/src/schema.js';
import { OLDEST, PROTOCOL } from '../../shared/src/version.js';
import { fail, need } from './lib/util.js';
import { lastRoute } from './routes.js';

const PAGE = 2000;
class Reject extends Error {}

/** Recibe lo pendiente de un dispositivo, lo fusiona y le devuelve lo que han hecho los demás. */
export function createSync({ db, now = Date.now, oldest = OLDEST, protocol: mine = PROTOCOL }) {
  const record = (user, id) => { const r = db.get('SELECT body FROM records WHERE user_id=? AND id=?', user, id); return r ? JSON.parse(r.body) : null; };

  /** Aplica una operación ya validada. Debe ir dentro de una transacción. */
  function apply(user, device, op) {
    const rec = record(user, op.entityId);
    if (rec && rec.entity !== op.entity) throw new Reject('El identificador ya se usa para otro tipo de dato');
    if (!rec?.created && op.kind !== 'create') throw new Reject('El dato que se cambia no existe');
    for (const [field, entity] of Object.entries(SCHEMA[op.entity].refs)) {
      const id = op.after[field];
      if (!id || (entity === 'exercise' && isCatalog(id))) continue;
      if (!db.get('SELECT 1 FROM records WHERE user_id=? AND id=? AND entity=?', user, id, entity)) throw new Reject(`No existe lo que indica «${field}»`);
    }
    const { lastInsertRowid } = db.run('INSERT INTO ops(user_id,id,device,entity_id,body,created_at) VALUES (?,?,?,?,?,?)', user, op.id, device, op.entityId, JSON.stringify(op), now());
    db.run('INSERT INTO records VALUES (?,?,?,?) ON CONFLICT(user_id,id) DO UPDATE SET body=excluded.body', user, op.entityId, op.entity, JSON.stringify(applyOp(rec, op)));
    return { id: op.id, seq: Number(lastInsertRowid) };
  }

  /** Un grupo entra entero o no entra. Si ya se había recibido (se perdió la respuesta), se contesta lo mismo. */
  function receive(user, device, g) {
    try {
      return { group: g.group, ops: db.tx(() => g.ops.map((op) => {
        const bad = validateOp(op);
        if (bad) throw new Reject(bad);
        if (op.group !== g.group || deviceOf(op.stamp) !== device) throw new Reject('La operación no corresponde a este envío');
        const old = db.get('SELECT seq FROM ops WHERE user_id=? AND id=?', user, op.id);
        return old ? { id: op.id, seq: old.seq } : apply(user, device, op);
      })) };
    } catch (e) {
      if (!(e instanceof Reject)) throw e;
      return { group: g.group, error: e.message };
    }
  }

  const r = Router();
  r.post('/sync', (req, res) => {
    const user = req.user.id, { protocol, device, cursor, groups } = req.body;
    need(Number.isSafeInteger(protocol), 'Versión no válida');
    if (protocol < oldest) fail(426, 'Esta versión de la app es antigua. Actualízala: lo pendiente se conserva', 'update');
    // De una app más nueva podrían llegar datos que aquí no se conocen: rechazarlos sería perderlos, así que se le pide que espere.
    if (protocol > mine) fail(412, 'El servidor aún no conoce esta versión de la app. Lo pendiente se conserva y se subirá cuando se actualice', 'wait');
    // La web cambia de cuenta con la cookie: sin esto, lo pendiente de la anterior acabaría en la nueva.
    if (req.body.user !== user) fail(401, 'Los datos de este dispositivo son de otra cuenta');
    need(typeof device === 'string' && DEVICE.test(device), 'Dispositivo no válido');
    need(cursor === null || (Number.isSafeInteger(cursor) && cursor >= 0), 'Cursor no válido');
    need(Array.isArray(groups) && groups.every((g) => g && typeof g.group === 'string' && Array.isArray(g.ops) && g.ops.length > 0), 'Grupos no válidos');
    need(groups.reduce((a, g) => a + g.ops.length, 0) <= MAX_GROUP, 'Demasiadas operaciones juntas', 413);
    // Un reloj muy adelantado ganaría siempre: el dispositivo debe corregir sus marcas y reenviar.
    const limit = now() + MAX_AHEAD_MS;
    if (groups.some((g) => g.ops.some((o) => typeof o?.stamp === 'string' && msOf(o.stamp) > limit))) return res.status(409).json({ error: 'El reloj del dispositivo va adelantado', code: 'clock', now: now() });

    const acks = groups.map((g) => receive(user, device, g)), routes = lastRoute(db, user);
    if (cursor === null) {
      const last = db.get('SELECT MAX(seq) m FROM ops WHERE user_id=?', user).m ?? 0;
      return res.json({ now: now(), acks, routes, snapshot: db.all('SELECT body FROM records WHERE user_id=?', user).map((x) => JSON.parse(x.body)), ops: [], cursor: last, more: false });
    }
    // Lo propio no se devuelve: ya va en `acks`.
    const rows = db.all('SELECT seq, device, body FROM ops WHERE user_id=? AND seq>? ORDER BY seq LIMIT ?', user, cursor, PAGE + 1), page = rows.slice(0, PAGE);
    res.json({ now: now(), acks, routes, cursor: page.at(-1)?.seq ?? cursor, more: rows.length > PAGE, ops: page.filter((x) => x.device !== device).map((x) => ({ seq: x.seq, op: JSON.parse(x.body) })) });
  });
  return r;
}

/** Rehace los registros de un usuario a partir de su histórico. Sirve para comprobar que ambos coinciden. */
export function rebuild(db, user) {
  const out = new Map();
  for (const x of db.all('SELECT body FROM ops WHERE user_id=? ORDER BY seq', user)) { const op = JSON.parse(x.body); out.set(op.entityId, applyOp(out.get(op.entityId), op)); }
  return out;
}
