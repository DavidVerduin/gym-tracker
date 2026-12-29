#!/usr/bin/env bash
# Compila la APK con la interfaz ya construida (frontend/dist). Necesita Java 21, Node y el SDK de Android: sin ellos, scripts/android.sh scripts/apk.sh …
# Uso: scripts/apk.sh <debug|release> <código de versión> [nombre de versión]. Deja test-results/apk/gym-<tipo>-<código>.apk
set -euo pipefail
cd "$(dirname "$0")/.."
type="${1:?debug o release}" code="${2:?código}" name="${3:-desarrollo}"
[ -f frontend/dist/frontend/browser/index.html ] || { echo "falta construir la interfaz: npm run build en frontend"; exit 1; }
(cd frontend && npx cap sync android >/dev/null)
(cd android && ./gradlew -q --console=plain "assemble${type^}" -PversionCode="$code" -PversionName="$name")
mkdir -p test-results/apk
out="test-results/apk/gym-$type-$code.apk"
cp "$(find "android/app/build/outputs/apk/$type" -name '*.apk' | head -1)" "$out"
echo "$out"
