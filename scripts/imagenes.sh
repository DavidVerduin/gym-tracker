#!/usr/bin/env bash
# Descarga en el servidor las fotos del catálogo de ejercicios, unos 50 MB. Una sola vez; si se corta, repítelo y sigue donde estaba.
# No van en el repositorio ni en la imagen: puede que tengan derechos, así que solo se ven con la sesión iniciada.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose exec -T gym-tracker node --disable-warning=ExperimentalWarning src/catalog-photos.js
