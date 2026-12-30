# Gym Tracker

La app se llama **Ogagym**; «Gym Tracker» es el nombre del repositorio.
Panel de entrenamiento para el móvil: cronómetro, ejercicios y música en una sola pantalla. Funciona sin conexión y se sincroniza con un servidor propio.

- **Web:** `docker compose up` y abre el puerto 4600.
- **Android:** descarga la [última APK](https://github.com/DavidVerduin/gym-tracker/releases/latest/download/gym-tracker.apk). Pasos y actualizaciones, en `wiki/instalar.md`.
- **HTTPS**, para que la web se instale y se abra sin conexión: con «HTTPS Certificates» activo en Tailscale, `tailscale serve --bg --https=8460 4600`. Después, en `.env`, `GYM_TRUST_PROXY` con la puerta de enlace que dé `docker network inspect gym-tracker_default`: sin ella la cookie no se marca como segura.
- **Cuenta:** la crea el servidor al arrancar, con el usuario `gym` y la contraseña que está en `/data/clave-inicial`: `docker exec gym-tracker cat /data/clave-inicial`. Es la que administra las demás. Si la olvidas, `scripts/cuenta.sh clave gym` pone una nueva; `scripts/cuenta.sh` enseña las otras órdenes.
- **Fotos de los ejercicios:** `scripts/imagenes.sh` las descarga una vez en el servidor. Sin ellas se ve un dibujo del músculo.
- **Copias:** una al día, en su propio volumen. `scripts/restaurar.sh` enseña las que hay y vuelve a la que elijas.

Por dónde va: `docs/progreso.md`.
