# Gym Tracker — Técnica
Diseño previsto; aún no hay código.

- **Interfaz:** Angular, la misma en la web y en la aplicación de Android, que se empaqueta con Capacitor.
- **Parte nativa:** cronómetro en la notificación, control de la música y pantalla encendida.
- **Servidor:** Node, Express y SQLite en un contenedor sin privilegios.
- **Datos:** cada cambio se guarda primero en el dispositivo, se puede deshacer y se fusiona con los de los demás.
- **Pruebas:** cada condición de cumplimiento tiene un test que la nombra. Lo que ningún test puede sustituir se comprueba a mano, en una issue por fase.
