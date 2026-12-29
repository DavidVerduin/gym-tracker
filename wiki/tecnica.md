# Gym Tracker — Técnica
- **Interfaz:** Angular, la misma en la web y en la aplicación de Android, que se empaqueta con Capacitor.
- **Parte nativa:** cronómetro en la notificación, control de la música y pantalla encendida.
- **Cronómetro:** se guarda cuándo empezó, no cuánto lleva. En Android el tiempo de la notificación lo dibuja el propio sistema, así que avanza aunque la aplicación esté cerrada; la cuenta usa el reloj interno del móvil y aguanta cambios de hora y reinicios.
- **Servidor:** Node, Express y SQLite en un contenedor sin privilegios.
- **Datos:** cada cambio se guarda primero en el dispositivo, se puede deshacer y se fusiona con los de los demás.
- **Pruebas:** cada condición de cumplimiento tiene un test que la nombra. Lo que ningún test puede sustituir se comprueba a mano, en una issue por fase.
