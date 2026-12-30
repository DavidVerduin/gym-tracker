#!/usr/bin/env bash
# Prueba la imagen tal como se despliega. Uso: scripts/smoke.sh <imagen>
# `prueba` nombra la condición de cumplimiento: la busca scripts/condiciones.py.
set -euo pipefail
cd "$(dirname "$0")/.."
export GYM_IMAGE="${1:?imagen}" GYM_NAME=gym-tracker-humo GYM_PORT=4699 GYM_VOLUME=gym-tracker-humo-data GYM_COPIES_VOLUME=gym-tracker-humo-copias GYM_USER=oga GYM_PASSWORD=clave-de-la-prueba COMPOSE_PROJECT_NAME=gym-tracker-humo
B=http://127.0.0.1:$GYM_PORT
end() { local c=$?; [ $c = 0 ] || { docker logs "$GYM_NAME" 2>&1; docker logs "$GYM_NAME-copias" 2>&1; } | tail -30; docker compose down -v >/dev/null 2>&1; exit $c; }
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
has '"apk":' "$B/api/version"
has "CACHE = " "$B/sw.js"
docker compose restart >/dev/null; ready

prueba T01-C1 sin privilegios, en solo lectura, con límites y solo en IPv4
for c in "$GYM_NAME" "$GYM_NAME-copias"; do
  [ "$(docker inspect -f '{{.Config.User}} {{.HostConfig.ReadonlyRootfs}} {{.HostConfig.CapDrop}} {{.HostConfig.SecurityOpt}} {{gt .HostConfig.Memory 0}}' "$c")" = 'node true [ALL] [no-new-privileges:true] true' ] || fallo "$c: faltan restricciones"
done
[ "$(docker port "$GYM_NAME")" = "4600/tcp -> 0.0.0.0:$GYM_PORT" ] || fallo "publicado fuera de IPv4"
[[ $(docker exec "$GYM_NAME" sh -c 'tr "\\0" " " </proc/1/cmdline') == *--permission* ]] || fallo "Node no está en modo restringido"
docker exec "$GYM_NAME" sh -c 'touch /app/x' 2>/dev/null && fallo "se puede escribir en la aplicación"
grep -q "GYM_PORT:-4600" docker-compose.yml || fallo "el puerto por defecto no es 4600"

prueba T06-C4 ni el repositorio ni la imagen llevan fotos de la base externa
# Las únicas imágenes son las del fondo de la aplicación, con su licencia al lado.
found=$(git ls-files | grep -v '^frontend/public/fondo/' | grep -iE '\.(jpe?g|webp|gif|avif|heic)$' || true)$(docker exec "$GYM_NAME" sh -c "find /app /data /copias /home /srv /opt -iregex '.*\.\(jpe?g\|webp\|gif\|avif\|heic\)' -not -path '*/node_modules/*' -not -path '*/fondo/*' 2>/dev/null" || true)
[ -z "$found" ] || fallo "hay fotos: $found"
[ -z "$(docker exec "$GYM_NAME" sh -c 'ls -A /data/catalogo 2>/dev/null' || true)" ] || fallo "la imagen trae el catálogo de fotos"

prueba T05-C6 una copia se restaura en un servidor nuevo con todos los datos
[ "$(docker inspect -f '{{.HostConfig.NetworkMode}}' "$GYM_NAME-copias")" = none ] || fallo "las copias tienen red"
[[ $(docker inspect -f '{{range .Mounts}}{{.Destination}} {{end}}' "$GYM_NAME") == '/data ' ]] || fallo "la aplicación llega a las copias"
jar=$(mktemp); api() { curl -sS -b "$jar" -c "$jar" -H 'content-type: application/json' "$@"; }
login() { api -o /dev/null -w '%{http_code}' -d '{"username":"oga","password":"clave-de-la-prueba"}' "$B/api/auth/login"; }
sync() { api -d "{\"protocol\":1,\"user\":\"$user\",\"device\":\"aaaaaa\",\"cursor\":null,\"groups\":[$1]}" "$B/api/sync"; }
apunta() { sync "{\"group\":\"grupo-$1\",\"ops\":[{\"id\":\"op-$1\",\"v\":1,\"group\":\"grupo-$1\",\"kind\":\"create\",\"entity\":\"session\",\"entityId\":\"sesion-$1\",\"before\":{},\"after\":{\"name\":\"Prueba\",\"start\":$1},\"base\":{},\"stamp\":\"00000000$1-0000-aaaaaa\",\"undoes\":null}]}"; }
[ "$(login)" = 200 ] || fallo "no se puede entrar"
user=$(api "$B/api/auth/session" | sed -E 's/.*"id":"([^"]+)".*/\1/')
[[ $(apunta 1) == *'"id":"sesion-1"'* ]] || fallo "no se puede apuntar"
# La copia la tiene que hacer el propio contenedor al arrancar, con sus restricciones: pedida con una orden suelta no las tendría.
copied() { local state; for _ in $(seq 60); do state=$(docker inspect -f '{{.State.Health.Status}}' "$GYM_NAME-copias"); [ "$state" = healthy ] && return; sleep .5; done; fallo "no hay copia del día ($state)"; }
docker exec "$GYM_NAME-copias" sh -c 'rm -f /copias/*.db'; docker restart "$GYM_NAME-copias" >/dev/null; copied
[[ $(apunta 2) == *'"id":"sesion-2"'* ]] || fallo "no se puede apuntar tras la copia"
docker compose down >/dev/null 2>&1; docker volume rm "$GYM_VOLUME" >/dev/null
scripts/restaurar.sh ultima; ready
[ "$(login)" = 200 ] || fallo "tras restaurar no se puede entrar"
now=$(sync ''); [[ $now == *'"id":"sesion-1"'* ]] || fallo "falta lo que había en la copia"
[[ $now != *'"id":"sesion-2"'* ]] || fallo "la prueba no ha restaurado nada"
[[ $(scripts/cuenta.sh clave oga) == *'Contraseña cambiada'* ]] && [ "$(login)" = 401 ] || fallo "no se puede cambiar la contraseña desde el servidor"
rm -f "$jar"
echo "imagen correcta"
