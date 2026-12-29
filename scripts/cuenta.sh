#!/usr/bin/env bash
# Crea una cuenta o, si ya existe, le pone una contraseña nueva y cierra sus dispositivos. La enseña una sola vez. Uso: scripts/cuenta.sh <usuario>
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose exec -T gym-tracker node --disable-warning=ExperimentalWarning src/account.js "${1:?usuario}"
