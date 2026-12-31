# Gym Tracker
Hereda `~/projects/CLAUDE.md` (convenciones del ecosistema). Aquí solo lo específico.
- La app se llama **Ogagym** en todo lo que se ve; `gym-tracker` se queda en el repositorio, la imagen, el fichero de la APK y el identificador.
- **Para continuar, empieza por `docs/progreso.md`.** Diseño en `docs/plan.md`; qué se pide, en `docs/requisitos.md`.
- Cada tarea se da por hecha según `docs/condiciones.md`. El test lleva en el nombre el identificador de la condición (`T08-C3`). Si cambia una condición, cambia también su issue.
- La pantalla de sesión sigue la maqueta `docs/maqueta/sesion.html`, con los cambios de la T20 y la T21; el cardio y «Apuntar otro día», `docs/maqueta/cardio.html`; correr fuera con mapa, `docs/maqueta/ruta.html`. Las alternativas están descartadas.
- La app no mide series ni descansos: decisión del propietario. Solo mide lo que se corre fuera con GPS (fase 8), porque lo pidió.
- Ninguna ruta de prueba es real ni de una persona: inventadas, o en un parque público.
- Estructura: `shared/` (reglas comunes a navegador y servidor, sin dependencias), `backend/` (Node 22 ESM, Express 5, `node:sqlite`), `frontend/` (Angular 22; la misma interfaz en la web y en la APK), `android/` (Capacitor 8 y Kotlin), `scripts/`, `wiki/`.
- Arranque: `docker compose up` (puerto 4600). Sin Node en el equipo: `scripts/dev.sh <carpeta> <comando>`. Lo del CI: `scripts/check.sh`. Solo navegador: `scripts/e2e.sh [filtro]`.
- Android sin instalar nada: `scripts/android.sh movil` arranca un móvil emulado, `scripts/android.sh scripts/apk.sh debug 1` compila y `scripts/android.sh android/pruebas/correr.sh [filtro]` prueba. Apágalo al terminar con `scripts/android.sh parar`.
- Paquetes nuevos: solo versiones con 7 días o más (`npm install --before=…`); lo comprueba `scripts/deps.py`.
- Cada PR se abre con `scripts/pr.sh`: exige «Resumen para la wiki» y **se fusiona solo con el CI en verde**.
- El repo es público: sin IPs, rutas del servidor, secretos, datos reales ni fotos de ejercicios de terceros.
