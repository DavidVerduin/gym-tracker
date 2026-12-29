# Gym Tracker
Panel de entrenamiento para el móvil: cronómetro, ejercicios y música en una sola pantalla. Funciona sin conexión y se sincroniza con un servidor propio.

- **Web:** `docker compose up` y abre el puerto 4600.
- **Android:** descarga la [última APK](https://github.com/DavidVerduin/gym-tracker/releases/latest/download/gym-tracker.apk).
- **Cuenta:** la crea el servidor al arrancar, con el usuario `gym` y la contraseña que está en `/data/clave-inicial`: `docker exec gym-tracker cat /data/clave-inicial`. Si la olvidas, `scripts/cuenta.sh gym` pone una nueva.
- **Fotos de los ejercicios:** `scripts/imagenes.sh` las descarga una vez en el servidor. Sin ellas se ve un dibujo del músculo.
- **Copias:** una al día, en su propio volumen. `scripts/restaurar.sh` enseña las que hay y vuelve a la que elijas.

En construcción: por dónde va está en `docs/progreso.md`.
