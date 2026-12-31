# Progreso

Punto de entrada para continuar si la sesión se corta. Se actualiza en cada PR.

**Ahora:** las 19 tareas del plan están hechas y desplegadas desde el 2026-12-29. El propietario ya la usa en su móvil y ha pedido cambios: T20 a T23, hechas, y T24 a T26 (cuentas de la casa), hechas. La fase 7 (cardio y sesiones de otro día, T27 a T31) está hecha: aprobó el plan el 2026-12-30. La fase 8 (correr fuera con mapa y tutoriales, T32 a T39) está en marcha: aprobó el plan el 2026-12-31 y pidió añadir los tutoriales (T39). Siguen pendientes sus pruebas manuales; cada fallo que encuentre pasa a ser una issue. Los PR se fusionan solos con el CI en verde.

| Tarea | Qué | Estado |
|---|---|---|
| T01 | Base: web, servidor, APK y CI | Hecha |
| T02 | Cronómetro que sigue fuera de la app | Hecha |
| T03 | Control de la música desde la app | Hecha |
| F1 | Pruebas manuales de la fase 1 | Pendiente |
| T04 | Motor de datos del dispositivo | Hecha |
| T05 | Servidor: cuenta, sincronización y copias | Hecha |
| T06 | Catálogo de ejercicios con imagen | Hecha |
| F2 | Pruebas manuales de la fase 2 | Pendiente |
| T07 | Base visual y temas de colores | Hecha |
| T08 | Panel de sesión | Hecha |
| T09 | Ficha para apuntar el ejercicio | Hecha |
| T10 | Empezar, terminar y recuperar la sesión | Hecha |
| T11 | Sesión completa dentro de la APK | Hecha |
| T12 | Instalar y actualizar | Hecha |
| T19 | Fondo de la app | Hecha |
| T20 | Panel de sesión: cambios tras usarlo | Hecha |
| T21 | Avance de la canción en la barra de música | Hecha |
| T22 | Barra de música más baja | Hecha |
| T23 | Animación de inicio y nombre Ogagym | Hecha |
| F3 | Pruebas manuales de la fase 3 | Pendiente |
| T13 | Preparar una sesión | Hecha |
| T14 | Grupos de sesiones | Hecha |
| T15 | Mapa muscular y aviso semanal | Hecha |
| F4 | Pruebas manuales de la fase 4 | Pendiente |
| T16 | Progreso por ejercicio | Hecha |
| T17 | Metas | Hecha |
| T18 | Análisis de calidad | Hecha |
| F5 | Pruebas manuales de la fase 5 | Pendiente |
| T24 | Cuentas en el servidor: administrador, invitaciones y registro | Hecha |
| T25 | Entrar o crear una cuenta desde la app | Hecha |
| T26 | Administrar cuentas e invitar | Hecha |
| F6 | Pruebas manuales de la fase 6 | Pendiente |
| T27 | Apuntar y corregir una sesión de otro día | Hecha |
| T28 | Datos y cuentas del cardio | Hecha |
| T29 | Cardio en la sesión | Hecha |
| T30 | Apuntar cardio desde el inicio | Hecha |
| T31 | Progreso y metas de cardio | Hecha |
| F7 | Pruebas manuales de la fase 7 | Pendiente |
| T32 | Cuentas de una ruta | Pendiente |
| T33 | Grabar la ruta con el GPS | Pendiente |
| T34 | El mapa | Pendiente |
| T35 | La sesión de correr | Pendiente |
| T36 | Resumen de la ruta | Pendiente |
| T37 | Rutas en la cuenta | Pendiente |
| T38 | Progreso con las rutas | Pendiente |
| T39 | Tutorial en cada pantalla | Pendiente |
| F8 | Pruebas manuales de la fase 8 | Pendiente |

En ese orden. T02 y T03 se pueden hacer a la vez.

## Pendiente del propietario
- Las pruebas manuales de cada fase: issues #19 a #23, #56, #64 y #79.
- Revisar en `requisitos.md` lo marcado como «propuesto» y las «Decisiones por defecto».
- Guardar fuera del servidor una copia de la clave de firma de la APK. Sin ella no se podría actualizar la app sin desinstalarla.
- Activar «HTTPS Certificates» en Tailscale (M2.1).
- Crear la cuenta de distribución limitada de Google (M3.7).
