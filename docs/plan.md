# Plan de Gym Tracker

Aplicación propia para entrenar en el gimnasio sin salir de ella: cronómetro, ejercicios y música en una pantalla. Estado: **aprobado el 2026-12-29**. «Gym Tracker» es un nombre provisional.

- Qué se pide y de dónde sale cada cosa: `requisitos.md`.
- Cuándo se da algo por hecho: `condiciones.md`. Lo que se comprueba a mano: `pruebas-manuales.md`.
- Por dónde va: `progreso.md`.

## Objetivos
1. Entrenar una sesión entera sin abrir otra app para el tiempo, la música o las notas.
2. Apuntar una serie con un toque, o todo el ejercicio de golpe al terminarlo.
3. No perder nunca nada: sin cobertura, si Android cierra la app o si se toca sin querer.
4. Saber qué falta por entrenar esta semana y si se progresa.

**Fuera de alcance por ahora:** iPhone, reloj inteligente, Google Play, compartir con otras personas, estiramientos, nutrición, y entrenamientos generados automáticamente.

## Vocabulario
- **Serie:** un peso y unas repeticiones, o un tiempo.
- **Vuelta:** en el cardio, lo que se repite. De seguido hay una sola.
- **Tramo:** la parte de una vuelta a una misma velocidad.
- **Ruta:** los puntos por los que se ha pasado, con su hora y su altura.
- **Parcial:** lo que se tarda en cada kilómetro de una ruta.
- **Sesión:** un entrenamiento, con sus ejercicios y series.
- **Sesión preparada:** la que se configura antes de ir.
- **Grupo de sesiones:** una rutina repartida en días, por ejemplo Empuje, Tirón y Pierna.

## Cómo está hecha
```
shared/     reglas comunes: datos, sincronización, cuentas de músculos y progreso
backend/    servidor: cuenta, sincronización, imágenes y copias
frontend/   la interfaz, la misma en la web y en la APK
android/    la APK: cronómetro en la notificación, música y pantalla encendida
```

| Pieza | Decisión | Motivo |
|---|---|---|
| Base | Node 22, Express 5, SQLite, Angular 22 y Docker, como Ogaspendio | Se reutilizan su sincronización, sus temas, su CI y el publicador de la wiki |
| APK | Capacitor 8, con dos piezas propias en Kotlin | La misma interfaz que la web. Solo es nativo lo que una web no puede hacer |
| Cronómetro | Se guarda cuándo empezó. En la notificación, el tiempo lo dibuja Android | Sigue siendo exacto aunque el sistema cierre la app |
| Música | Permiso de acceso a notificaciones de Android, en lugar de la API de Spotify | Sirve para cualquier reproductor, sin conexión, sin claves y sin límite de usuarios |
| Datos | Cada cambio es una operación con inversa que se guarda en el móvil y luego se envía | Funciona sin red, se puede deshacer y dos dispositivos no se pisan |
| Pesos | Gramos enteros | Sin errores de redondeo |
| Acceso de la APK | Una llave por dispositivo, que se puede retirar | La cookie de Ogaspendio solo sirve dentro de su propia web |
| Conexión | HTTPS con Tailscale, sin abrir nada a internet | Como el resto del ecosistema |
| Ejercicios | Datos de [free-exercise-db](https://github.com/yuhonas/free-exercise-db), con nombres propios en español | 897 ejercicios con sus músculos, de dominio público. Entran los 741 de fuerza, potencia y saltos y, en la fase 7, los 35 de cardio |
| Fotos | Se descargan en el servidor y nunca van en el repositorio | La propia base avisa de que pueden tener derechos, y este repositorio es público |
| Puerto | 4600 | Libre |

### Qué hace cada versión
| | APK | Web |
|---|---|---|
| Preparar sesiones, histórico, progreso y metas | Sí | Sí |
| Apuntar una sesión | Sí | Sí |
| Funcionar sin conexión | Sí | Sí, instalada y con HTTPS |
| Cronómetro visible fuera de la app | Sí | No: se recalcula al volver |
| Grabar una ruta con el GPS (fase 8) | Sí | No: solo la enseña |
| Controlar la música y mantener la pantalla encendida | Sí | No |

## Fases y tareas
Una issue, una rama y un PR por tarea. Las pruebas manuales de cada fase tienen su propia issue. Hay un hito de GitHub por fase.

### Fase 1 · Viabilidad en el móvil

Comprobar cuanto antes lo único que podría obligar a cambiar el diseño: el cronómetro fuera de la app y el control de la música.

**Cumplida cuando:** El cronómetro no pierde el tiempo al cambiar de app o bloquear el móvil, y la música se controla sin abrir Spotify.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T01 | Base: web, servidor, APK y CI | — | [#1](https://github.com/DavidVerduin/gym-tracker/issues/1) |
| T02 | Cronómetro que sigue fuera de la app | T01 | [#2](https://github.com/DavidVerduin/gym-tracker/issues/2) |
| T03 | Control de la música desde la app | T01 | [#3](https://github.com/DavidVerduin/gym-tracker/issues/3) |
| M1.1–M1.5 | Pruebas manuales de la fase | Todas las anteriores | [#19](https://github.com/DavidVerduin/gym-tracker/issues/19) |

### Fase 2 · Datos que no se pierden

Guardar al instante, funcionar sin conexión y sincronizar. Va antes que las pantallas porque todas dependen de ello.

**Cumplida cuando:** Lo apuntado sin conexión en un dispositivo aparece en el otro al reconectar, sin duplicados ni pérdidas.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T04 | Motor de datos del dispositivo | T01 | [#4](https://github.com/DavidVerduin/gym-tracker/issues/4) |
| T05 | Servidor: cuenta, sincronización y copias | T04 | [#5](https://github.com/DavidVerduin/gym-tracker/issues/5) |
| T06 | Catálogo de ejercicios con imagen | T05 | [#6](https://github.com/DavidVerduin/gym-tracker/issues/6) |
| M2.1–M2.4 | Pruebas manuales de la fase | Todas las anteriores | [#20](https://github.com/DavidVerduin/gym-tracker/issues/20) |

### Fase 3 · La sesión en el gimnasio

El panel de la maqueta elegida, funcionando de verdad dentro de la APK.

**Cumplida cuando:** Haces un entrenamiento real completo sin salir de la app y sin cobertura. **Desde aquí ya se puede usar a diario.**

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T07 | Base visual y temas de colores | T05 | [#7](https://github.com/DavidVerduin/gym-tracker/issues/7) |
| T08 | Panel de sesión | T06, T07 | [#8](https://github.com/DavidVerduin/gym-tracker/issues/8) |
| T09 | Ficha para apuntar el ejercicio | T08 | [#9](https://github.com/DavidVerduin/gym-tracker/issues/9) |
| T10 | Empezar, terminar y recuperar la sesión | T08 | [#10](https://github.com/DavidVerduin/gym-tracker/issues/10) |
| T11 | Sesión completa dentro de la APK | T02, T03, T09, T10 | [#11](https://github.com/DavidVerduin/gym-tracker/issues/11) |
| T12 | Instalar y actualizar | T05, T11 | [#12](https://github.com/DavidVerduin/gym-tracker/issues/12) |
| T19 | Fondo de la app | T08 | [#27](https://github.com/DavidVerduin/gym-tracker/issues/27) |
| T20 | Panel de sesión: cambios tras usarlo | T08, T09, T10 | [#48](https://github.com/DavidVerduin/gym-tracker/issues/48) |
| T21 | Avance de la canción en la barra de música | T03, T20 | [#49](https://github.com/DavidVerduin/gym-tracker/issues/49) |
| T22 | Barra de música más baja | T21 | [#52](https://github.com/DavidVerduin/gym-tracker/issues/52) |
| T23 | Animación de inicio y nombre Ogagym | T22 | [#53](https://github.com/DavidVerduin/gym-tracker/issues/53) |
| M3.1–M3.7 | Pruebas manuales de la fase | Todas las anteriores | [#21](https://github.com/DavidVerduin/gym-tracker/issues/21) |

### Fase 4 · Preparar la semana

Configurar sesiones y grupos de sesiones, y ver qué músculos quedan sin trabajar.

**Cumplida cuando:** Preparas tu semana real y el aviso de grupos que faltan acierta.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T13 | Preparar una sesión | T06, T10 | [#13](https://github.com/DavidVerduin/gym-tracker/issues/13) |
| T14 | Grupos de sesiones | T13 | [#14](https://github.com/DavidVerduin/gym-tracker/issues/14) |
| T15 | Mapa muscular y aviso semanal | T13, T14 | [#15](https://github.com/DavidVerduin/gym-tracker/issues/15) |
| M4.1–M4.3 | Pruebas manuales de la fase | Todas las anteriores | [#22](https://github.com/DavidVerduin/gym-tracker/issues/22) |

### Fase 5 · Progreso y calidad

Sacar partido a lo apuntado: evolución, metas y análisis.

**Cumplida cuando:** Los números coinciden con los calculados a mano y las observaciones te resultan útiles.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T16 | Progreso por ejercicio | T09 | [#16](https://github.com/DavidVerduin/gym-tracker/issues/16) |
| T17 | Metas | T16 | [#17](https://github.com/DavidVerduin/gym-tracker/issues/17) |
| T18 | Análisis de calidad | T14, T15, T16 | [#18](https://github.com/DavidVerduin/gym-tracker/issues/18) |
| M5.1–M5.3 | Pruebas manuales de la fase | Todas las anteriores | [#23](https://github.com/DavidVerduin/gym-tracker/issues/23) |

### Fase 6 · Cuentas de la casa

Que cada persona de la casa tenga su cuenta, y que una administradora las gestione desde la app. Añadida por el propietario el 2026-12-30.

**Cumplida cuando:** Alguien de tu casa crea su cuenta con tu invitación y entrena con ella, sin que toques el servidor.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T24 | Cuentas en el servidor: administrador, invitaciones y registro | T05 | [#57](https://github.com/DavidVerduin/gym-tracker/issues/57) |
| T25 | Entrar o crear una cuenta desde la app | T24 | [#58](https://github.com/DavidVerduin/gym-tracker/issues/58) |
| T26 | Administrar cuentas e invitar | T24, T25 | [#59](https://github.com/DavidVerduin/gym-tracker/issues/59) |
| M6.1–M6.2 | Pruebas manuales de la fase | Todas las anteriores | [#56](https://github.com/DavidVerduin/gym-tracker/issues/56) |

### Fase 7 · Cardio y sesiones de otro día

Apuntar el cardio como se hace de verdad, de seguido o por intervalos, y poder apuntar cualquier sesión después de hecha. Pedida por el propietario el 2026-12-30.

**Cumplida cuando:** Apuntas tus dos formas de hacer cardio y una sesión de otro día sin pararte a pensar cómo, y ves si mejoras.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T27 | Apuntar y corregir una sesión de otro día | T10, T13, T16 | [#65](https://github.com/DavidVerduin/gym-tracker/issues/65) |
| T28 | Datos y cuentas del cardio | T05, T09 | [#66](https://github.com/DavidVerduin/gym-tracker/issues/66) |
| T29 | Cardio en la sesión | T28 | [#67](https://github.com/DavidVerduin/gym-tracker/issues/67) |
| T30 | Apuntar cardio desde el inicio | T27, T29 | [#68](https://github.com/DavidVerduin/gym-tracker/issues/68) |
| T31 | Progreso y metas de cardio | T29 | [#69](https://github.com/DavidVerduin/gym-tracker/issues/69) |
| M7.1–M7.4 | Pruebas manuales de la fase | Todas las anteriores | [#64](https://github.com/DavidVerduin/gym-tracker/issues/64) |

La T27 va primero porque no depende del cardio y ya sirve para las pesas. La maqueta del cardio y de «Apuntar otro día» está en `docs/maqueta/cardio.html`.

**Cómo se guarda el cardio.** Un ejercicio de cardio de la sesión tiene vueltas, igual que uno de pesas tiene series: por eso «+1», el borde, el orden y la sincronización sirven tal cual. Cada vuelta lleva uno o varios tramos.

| Dato de un tramo | Cómo se guarda | En qué cardio |
|---|---|---|
| Distancia | Metros enteros | Todos menos los que van solo por tiempo |
| Tiempo | Segundos | Todos |
| Velocidad o ritmo | Metros por hora, y se enseña en km/h, min/km, por 500 m o por 100 m | Los que tienen distancia |
| Inclinación | Décimas de punto | Cinta |
| Desnivel | Metros | A pie y en bici, fuera |
| Nivel | Número | Bici estática, elíptica, remo, escaladora y otros |

«5 km andando» es una vuelta con un tramo. «4 × 7:30 a 10 km/h y 2:30 a 12» son cuatro vueltas de dos tramos.

### Fase 8 · Correr fuera con mapa

Grabar con el GPS lo que se corre al aire libre, verlo en un mapa mientras se corre y tener al terminar los parciales, el ritmo y el desnivel. Pedida por el propietario el 2026-12-31.

**Cumplida cuando:** Sales a correr con el móvil en el bolsillo, al terminar está la ruta entera con sus datos, y te los crees.

| Tarea | Qué | Depende de | Issue |
|---|---|---|---|
| T32 | Cuentas de una ruta | T28 | [#80](https://github.com/DavidVerduin/gym-tracker/issues/80) |
| T33 | Grabar la ruta con el GPS | T02, T11, T32 | [#81](https://github.com/DavidVerduin/gym-tracker/issues/81) |
| T34 | El mapa | T07 | [#82](https://github.com/DavidVerduin/gym-tracker/issues/82) |
| T35 | La sesión de correr | T29, T33, T34 | [#83](https://github.com/DavidVerduin/gym-tracker/issues/83) |
| T36 | Resumen de la ruta | T35 | [#84](https://github.com/DavidVerduin/gym-tracker/issues/84) |
| T37 | Rutas en la cuenta | T05, T32, T36 | [#85](https://github.com/DavidVerduin/gym-tracker/issues/85) |
| T38 | Progreso con las rutas | T31, T36 | [#86](https://github.com/DavidVerduin/gym-tracker/issues/86) |
| T39 | Tutorial en cada pantalla | T35, T36 | [#88](https://github.com/DavidVerduin/gym-tracker/issues/88) |
| M8.1–M8.6 | Pruebas manuales de la fase | Todas las anteriores | [#79](https://github.com/DavidVerduin/gym-tracker/issues/79) |

Las cuentas, el GPS y el mapa van primero y por separado: así la pantalla de sesión no se toca hasta que las tres piezas están probadas. La maqueta está en `docs/maqueta/ruta.html`. Los tutoriales (T39) no son solo de correr: los pidió el propietario al aprobar la fase y van al final para explicar las pantallas como quedan.

**Por dónde pasa una ruta.**

| Paso | Dónde | Qué ocurre |
|---|---|---|
| 1 | Android | Un servicio con notificación recibe un punto por segundo y lo guarda en el móvil al momento |
| 2 | Reglas comunes | Limpian los puntos y calculan distancia, ritmo, parciales y desnivel |
| 3 | Interfaz | Dibuja la ruta sobre el mapa. Con la pantalla apagada no hace nada |
| 4 | Al terminar | La distancia, el tiempo y el desnivel se apuntan en el ejercicio, como si se escribieran a mano |
| 5 | Servidor propio | La ruta se sube aparte, como las fotos, cuando hay conexión |

| Pieza | Decisión | Motivo |
|---|---|---|
| Dibujo del mapa | [MapLibre](https://maplibre.org) | Libre, se colorea con los temas de la app y permite inclinar. Se carga solo al entrar en el mapa |
| Mapa de calle | [OpenFreeMap](https://openfreemap.org), con datos de OpenStreetMap | Gratis, sin clave y sin límite de uso. Sus [condiciones](https://openfreemap.org/tos/) permiten guardar zonas pequeñas |
| Foto aérea | [PNOA](https://pnoa.ign.es), del Instituto Geográfico Nacional | Gratis, sin clave y con mucho detalle, solo en España |
| Alturas | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) | Gratis y sin clave. Solo se usa si el móvil no tiene barómetro |
| GPS | El de Android, sin los servicios de Google | Basta para esto y no añade dependencias |
| Permiso | Ubicación «mientras se usa la app» | Con el servicio en marcha, Android lo permite también con la pantalla apagada |

La fase 1 va primero porque es la que puede cambiar el resto. T02 y T03 se pueden hacer a la vez.

## Cómo se comprueba cada cambio
En cada PR el CI ejecuta las pruebas de reglas, de servidor, de navegador (móvil y ordenador, con accesibilidad) y de la imagen. Las de Android usan un móvil emulado y tardan más: se ejecutan cuando el cambio afecta a la APK o a la interfaz, y siempre antes de publicar una versión.

- Todo fallo corregido empieza por un test que lo reproduce.
- Cobertura mínima: 90 %, y 95 % en `shared/`, como en Ogaspendio.
- Una condición que solo se pueda comprobar a mano pasa a automática en cuanto haya forma de hacerlo.

**Fusión:** cada PR se fusiona solo cuando el CI está en verde. Lo autorizó el propietario el 2026-12-29 para este repositorio.

**Pruebas manuales:** el propietario ha pedido dejarlas para el final. Por eso una fase empieza aunque falten las manuales de la anterior; hasta que se hagan, ninguna se da por cumplida.

**Wiki:** proyecto `gym-tracker`, con estos documentos y una entrada de historial por cada PR fusionado.

## Riesgos
| Riesgo | Cómo se reduce |
|---|---|
| Google [extiende en 2027](https://developer.android.com/developer-verification) la verificación de desarrolladores a las apps instaladas fuera de la tienda | [Cuenta gratuita de distribución limitada](https://developer.android.com/developer-verification/guides/limited-distribution), hasta 50 dispositivos y sin documento de identidad (M3.7). Si no, el modo avanzado de Android o la instalación por cable |
| Android restringe el permiso de la música en apps de fuera de la tienda | Se comprueba en la fase 1, con guía paso a paso. Si no se puede, queda un botón que abre Spotify |
| El ahorro de batería de algunas marcas cierra apps | El tiempo no depende de que la app siga viva. Se comprueba en M1.2 |
| Perder la clave de firma obligaría a desinstalar para actualizar | Está en el servidor, fuera del repositorio, y como secreto de GitHub. El propietario debe guardar otra copia |
| Sin Tailscale activo no se sincroniza | Lo pendiente se queda en el móvil y el contador lo enseña siempre |
| La sincronización es la parte más delicada | Se parte de un motor ya probado y va antes que las pantallas |
| La repetición máxima y los objetivos de series son estimaciones | La app lo dice, enseña de dónde salen y deja cambiarlos |
| La app se actualiza a mano y el servidor solo: durante unas horas pueden no ir a la par, y lo que un servidor antiguo no entiende lo rechaza | La app espera a que el servidor la entienda y lo guarda mientras tanto. Una app anterior pide actualizarse sin perder nada (T28-C7) |
| El cardio toca casi todas las pantallas que ya se usan | Primero los datos y sus cuentas, sin nada a la vista. Las pruebas de las pesas no se cambian: tienen que seguir pasando tal cual (T29-C8) |
| El ahorro de batería de Xiaomi y otras marcas puede cortar la ruta | Servicio con notificación, cada punto se guarda al llegar y la app guía para quitar las restricciones (T33-C2). Se comprueba en M8.1 |
| La altura del GPS falla por decenas de metros | Barómetro si lo hay y, si no, un mapa de alturas (T36-C4) |
| Los mapas son servicios gratuitos de terceros y podrían cambiar o cerrar | La ruta se graba y se ve sin ellos (T34-C4). La dirección de cada uno está en un solo sitio |
| Una ruta dice dónde vive quien la corre | No sale del móvil y del servidor propio, y ni quien administra la ve (T34-C6, T37-C2) |
| La sesión es la pantalla que más se usa | Las cuentas, el GPS y el mapa se hacen antes, sin tocarla. Las pruebas anteriores no se cambian (T35-C12) |
