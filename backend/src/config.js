const int = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);

/** Toda la configuración sale del entorno y tiene valor por defecto. */
export function loadConfig(env = process.env) {
  return {
    port: int(env.PORT, 4600),
    dataDir: env.DATA_DIR || './data',
    staticDir: env.STATIC_DIR || '../frontend/dist/frontend/browser',
    // Cuenta que se crea en el primer arranque. Sin contraseña, se genera una y se deja en `clave-inicial`, junto a los datos.
    user: (env.ACCOUNT_USER || 'gym').toLowerCase(),
    password: env.ACCOUNT_PASSWORD || '',
    // Por defecto no se cree a nadie la cabecera X-Forwarded-*. Con un proxy delante (`tailscale serve`), aquí va su dirección exacta.
    trustProxy: (env.TRUST_PROXY ?? '').split(',').map((x) => x.trim()).filter(Boolean),
    sessionDays: int(env.SESSION_DAYS, 180),
    loginMaxAttempts: int(env.LOGIN_MAX_ATTEMPTS, 8),
    loginWindowMs: int(env.LOGIN_WINDOW_MS, 15 * 60_000),
    // Número de la última APK publicada. Lo pone el CI al construir la imagen.
    apk: int(env.APK_CODE, 0),
    backupsKept: int(env.MIGRATION_BACKUPS, 5),
  };
}
