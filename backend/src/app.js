import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { MAP_HOSTS } from '../../shared/src/map.js';
import { OLDEST, PROTOCOL } from '../../shared/src/version.js';
import { createAdmin } from './admin.js';
import { createAuth } from './auth.js';
import { fail } from './lib/util.js';
import { createPhotos } from './photos.js';
import { createRoutes } from './routes.js';
import { createSync } from './sync.js';

const CSP = Object.entries({
  'default-src': "'self'", 'script-src': "'self'", 'style-src': "'self' 'unsafe-inline'", 'img-src': "'self' data: blob:",
  'connect-src': `'self' ${MAP_HOSTS.join(' ')}`, 'font-src': "'self' data:", 'worker-src': "'self'", 'manifest-src': "'self'", 'object-src': "'none'",
  'base-uri': "'self'", 'form-action': "'self'", 'frame-ancestors': "'none'",
}).map((x) => x.join(' ')).join('; ');

/** Desde dónde se puede cambiar algo: la propia web y la APK, que se presenta como https://localhost. Sin origen no es una web ajena: los navegadores siempre lo mandan. */
export function trusted(req) {
  const o = req.headers.origin;
  if (!o || o === 'https://localhost') return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
}

export function createApp({ db, config, log = console, now, oldest, protocol }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use((_req, res, next) => {
    res.set({ 'Content-Security-Policy': CSP, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
    next();
  });
  app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); if (!['GET', 'HEAD'].includes(req.method) && !trusted(req)) fail(403, 'Origen no permitido'); next(); });
  const auth = createAuth(db, config, now), small = express.json({ limit: '256kb' }), large = express.json({ limit: '20mb' });
  const heavy = (req) => req.path === '/api/sync' || (req.method === 'PUT' && /^\/api\/(photos|routes)\//.test(req.path));
  app.use((req, res, next) => (heavy(req) ? auth.requireUser(req, res, () => large(req, res, next)) : small(req, res, next)));
  app.use((req, _res, next) => { if (!req.body || typeof req.body !== 'object') req.body = {}; next(); });
  app.get('/api/health', (_req, res) => { db.get('SELECT 1'); res.json({ status: 'ok', protocol: PROTOCOL }); });
  // Sin cuenta a propósito: quien tiene que actualizar puede no poder entrar. No dice nada que no esté en GitHub.
  app.get('/api/version', (_req, res) => res.json({ protocol: PROTOCOL, oldest: oldest ?? OLDEST, apk: config.apk || null }));
  app.use('/api/auth', auth.router);
  app.use('/api/admin', auth.requireUser, createAdmin({ db, now, log }));
  app.use('/api', auth.requireUser, createSync({ db, now, oldest, protocol }), createPhotos({ db, config, now }), createRoutes({ db }));
  app.use('/api', () => fail(404, 'No existe'));

  if (fs.existsSync(config.staticDir)) {
    const root = path.resolve(config.staticDir);
    // Los ficheros con hash no cambian; el resto se revalida siempre.
    app.use(express.static(root, { setHeaders: (res, f) => res.set('Cache-Control', /-[\w-]{8}\.(js|css|woff2?)$/.test(f) ? 'public, max-age=31536000, immutable' : 'no-cache') }));
    app.get(/^\/(?!api\/)[^.]*$/, (_req, res) => res.sendFile('index.html', { root }));
  }

  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) log.error('[http]', err);
    const message = err.type === 'entity.parse.failed' ? 'JSON inválido' : err.type === 'entity.too.large' ? 'Demasiado grande' : err.message;
    res.status(status).json({ error: status >= 500 ? 'Error interno' : message, ...(err.code && status < 500 ? { code: err.code } : {}) });
  });
  return app;
}
