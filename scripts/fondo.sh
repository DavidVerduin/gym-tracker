#!/usr/bin/env bash
# Vuelve a generar las imágenes de fondo (`frontend/public/fondo/`) a partir de la original de Android. Solo hace falta si cambian los tonos de un tema o hay uno nuevo.
set -euo pipefail
cd "$(dirname "$0")/.."
FROM=https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-16.0.0_r1/core/res/res/drawable-sw720dp-nodpi/default_wallpaper.png
mkdir -p test-results/fondo
curl -sSf -m 120 "$FROM?format=TEXT" | base64 -d >test-results/fondo/original.png
echo "d6c7ae365a8b4ee89caba4abc82127ba97e6b908732e2c28c2fb0f05ef941890  test-results/fondo/original.png" | sha256sum -c --quiet
scripts/dev.sh frontend node scripts/fondo.mjs ../test-results/fondo/original.png
