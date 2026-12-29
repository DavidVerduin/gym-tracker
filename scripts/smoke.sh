#!/usr/bin/env bash
# Prueba la imagen tal como se despliega. Uso: scripts/smoke.sh <imagen>
# `prueba` nombra la condición de cumplimiento: la busca scripts/condiciones.py.
set -euo pipefail
cd "$(dirname "$0")/.."
export GYM_IMAGE="${1:?imagen}" GYM_NAME=gym-tracker-humo GYM_PORT=4699 GYM_VOLUME=gym-tracker-humo-data COMPOSE_PROJECT_NAME=gym-tracker-humo
B=http://127.0.0.1:$GYM_PORT
end() { local c=$?; [ $c = 0 ] || docker logs "$GYM_NAME" 2>&1 | tail -30; docker compose down -v >/dev/null 2>&1; exit $c; }
trap end EXIT
prueba() { echo "· $*"; }
fallo() { echo "FALLO: $*"; exit 1; }
ready() { for _ in $(seq 40); do curl -sf "$B/api/health" >/dev/null && return; sleep .5; done; fallo "no arranca"; }
has() { local t=$1; shift; local out; out=$(curl -sSf "$@"); [[ $out == *"$t"* ]] || fallo "falta $t en: ${out:0:300}"; }

prueba T01-C1 arranca sin configurar nada y enseña la web
docker compose down -v --remove-orphans >/dev/null 2>&1 || true # restos de una prueba cortada
docker compose up -d --no-build
ready
has '<app-root>' "$B/"
has '"status":"ok"' "$B/api/health"
docker compose restart >/dev/null; ready

prueba T01-C1 sin privilegios, en solo lectura, con límites y solo en IPv4
[ "$(docker inspect -f '{{.Config.User}} {{.HostConfig.ReadonlyRootfs}} {{.HostConfig.CapDrop}} {{.HostConfig.SecurityOpt}} {{gt .HostConfig.Memory 0}}' "$GYM_NAME")" = 'node true [ALL] [no-new-privileges:true] true' ] || fallo "faltan restricciones"
[ "$(docker port "$GYM_NAME")" = "4600/tcp -> 0.0.0.0:$GYM_PORT" ] || fallo "publicado fuera de IPv4"
[[ $(docker exec "$GYM_NAME" sh -c 'tr "\\0" " " </proc/1/cmdline') == *--permission* ]] || fallo "Node no está en modo restringido"
docker exec "$GYM_NAME" sh -c 'touch /app/x' 2>/dev/null && fallo "se puede escribir en la aplicación"
grep -q "GYM_PORT:-4600" docker-compose.yml || fallo "el puerto por defecto no es 4600"
echo "imagen correcta"
