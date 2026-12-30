#!/usr/bin/env bash
# Las cuentas desde el servidor, por si no se puede desde la aplicación. Uso: scripts/cuenta.sh lista | crear <usuario> | clave <usuario> | admin <usuario>
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose exec -T gym-tracker node --disable-warning=ExperimentalWarning src/account.js "$@"
