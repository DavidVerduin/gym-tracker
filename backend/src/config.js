const int = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);

/** Toda la configuración sale del entorno y tiene valor por defecto. */
export function loadConfig(env = process.env) {
  return {
    port: int(env.PORT, 4600),
    dataDir: env.DATA_DIR || './data',
    staticDir: env.STATIC_DIR || '../frontend/dist/frontend/browser',
    // Por defecto no se cree a nadie la cabecera X-Forwarded-*. Con un proxy delante (`tailscale serve`), aquí va su dirección exacta.
    trustProxy: (env.TRUST_PROXY ?? '').split(',').map((x) => x.trim()).filter(Boolean),
  };
}
