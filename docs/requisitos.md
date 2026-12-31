# Requisitos de Gym Tracker

Cada requisito dice de dónde sale: **pedido** por el propietario, **aceptado** (propuesto y aprobado por él, también al elegir la maqueta) o **propuesto**, que está en el plan pero aún puede quitarse o cambiarse.

## En la sesión
| Id | Requisito | Origen | Tarea |
|---|---|---|---|
| R01 | Cronómetro, ejercicios y música en un solo panel, sin tener que salir a otra app | Pedido | T08, T11 |
| R02 | Cronómetro como el de Android: iniciar, pausar y reiniciar | Pedido | T02, T08 |
| R03 | El cronómetro sigue al cambiar a otra app | Pedido | T02 |
| R04 | Cifras muy grandes, legibles de lejos, y pantalla encendida durante la sesión | Aceptado | T08, T11 |
| R05 | La app no mide series ni descansos: se calculan mirando el cronómetro | Pedido | T02, T08 |
| R06 | La duración de la sesión va aparte y no se pierde al reiniciar el cronómetro. Se ve al terminar, en el resumen | Aceptado | T10, T20 |
| R07 | Pausar y reiniciar desde la notificación | Propuesto | T02 |
| R08 | Cada ejercicio es una pastilla con su imagen de fondo, fundido lateral a negro y su nombre | Pedido | T08 |
| R09 | Solo se desplaza la lista de ejercicios; lo demás queda fijo | Pedido | T08 |
| R10 | Cambiar el orden de los ejercicios | Pedido | T08 |
| R11 | Un toque en un botón apunta una serie | Pedido | T08 |
| R12 | El borde de la pastilla se llena con las series hechas | Pedido | T08 |
| R13 | Al tocar un ejercicio se apuntan peso, repeticiones y descanso | Pedido | T09 |
| R14 | Cambiar todas las series a la vez o solo una | Aceptado | T09 |
| R15 | Ejercicios por tiempo y sin peso | Aceptado | T09 |
| R16 | Histórico del ejercicio desde su detalle | Pedido | T09, T16 |
| R17 | Música en la parte de abajo, pensada para Spotify, solo con una sesión en marcha | Pedido | T03, T11, T20 |
| R37 | Encima del cronómetro solo sale un aviso, y solo si falla la sincronización | Pedido | T20 |
| R38 | El ejercicio que se empieza se coloca detrás del último terminado y se ve el primero; al completarlo, la lista va al siguiente | Pedido | T20 |
| R39 | Los avisos, como el de «Deshacer», se quitan deslizándolos a los lados | Pedido | T20 |
| R40 | Una línea en la barra de música marca por dónde va la canción: opaca a la izquierda y algo transparente a la derecha | Pedido | T21 |
| R41 | La barra de música deja el mismo espacio debajo de los botones que encima | Pedido | T22 |
| R42 | Animación al abrir la app: una mancuerna que se abre con el nombre OGAGYM como barra, gira, y sus discos crecen hasta el ancho de la pantalla y se convierten en la app. No bloquea nada | Pedido | T23 |
| R43 | La app se llama Ogagym en todo lo que se ve. El repositorio, la imagen, el fichero de la APK y el identificador se quedan como estaban | Pedido | T23 |

## Datos
| Id | Requisito | Origen | Tarea |
|---|---|---|---|
| R18 | Guardado inmediato | Pedido | T04, T10 |
| R19 | Uso sin conexión, y sincronización al recuperarla | Pedido | T04, T05 |
| R20 | APK de Android con Capacitor y versión web en el servidor, con los mismos datos | Pedido | T01, T05, T12 |
| R21 | Reutilizar la sincronización de Ogaspendio | Pedido | T04, T05 |
| R22 | Imágenes descargadas para verlas sin cobertura | Pedido | T06, T13 |
| R23 | Aviso de versión nueva de la APK | Propuesto | T12 |

## Fuera de la sesión
| Id | Requisito | Origen | Tarea |
|---|---|---|---|
| R24 | Configurar la próxima sesión añadiendo ejercicios | Pedido | T13 |
| R25 | Base de ejercicios con imagen. Primero salen los ya usados y después las recomendaciones | Pedido | T06, T13 |
| R26 | Ejercicios propios con foto propia | Propuesto | T06 |
| R27 | Cuerpo humano que se colorea con los músculos entrenados | Pedido | T15 |
| R28 | Aviso al aceptar la sesión con los grupos musculares que faltan, contando la semana | Pedido | T15 |
| R29 | No avisar de lo que ya cubren las sesiones que quedan esa semana | Propuesto | T15 |
| R30 | Grupos de sesiones | Pedido | T14 |
| R31 | Consultar el progreso de cada ejercicio | Pedido | T16 |
| R32 | Metas | Pedido | T17 |
| R33 | Análisis de calidad | Pedido | T18 |
| R34 | El análisis da observaciones con sus datos, sin una nota global | Propuesto | T18 |
| R35 | Temas de colores | Pedido | T07 |
| R36 | De fondo, la mancha azul sobre negro de la pantalla de bloqueo de Android | Pedido | T19 |

## Cuentas
| Id | Requisito | Origen | Tarea |
|---|---|---|---|
| R44 | Una cuenta administradora con toda la gestión de cuentas en la app | Pedido | T24, T26 |
| R45 | Una sección para invitar que da el enlace y el QR | Pedido | T24, T26 |
| R46 | Autenticación robusta con usuario y contraseña | Pedido | T24 |
| R47 | Al entrar en la cuenta, la opción de registrarse además de la de iniciar sesión | Pedido | T25 |
| R48 | Se puede usar todo en local, sin cuenta. Una cuenta por dispositivo | Pedido | T25 |
| R49 | La dirección del servidor la escribe cada persona, también al registrarse | Pedido | T25 |
| R50 | Abrir el enlace de la invitación rellena la dirección y el código | Propuesto | T25 |

## Cardio y sesiones de otro día
| Id | Requisito | Origen | Tarea |
|---|---|---|---|
| R51 | Cardio de seguido, por ejemplo 5 km andando en la cinta | Pedido | T28, T29 |
| R52 | Cardio por intervalos, con tramos a distinta velocidad que se repiten | Pedido | T28, T29 |
| R53 | Vale para cinta, bici, elíptica, correr fuera y otros | Pedido | T28, T29 |
| R54 | Inclinación en la cinta | Pedido | T28, T29 |
| R55 | El cardio no depende del cronómetro: vale lo que se apunte. Lo que se graba con GPS (fase 8) sí lleva su tiempo, y también se puede corregir | Pedido | T29, T35 |
| R56 | El cardio es un ejercicio más de la sesión, también en las preparadas | Aceptado | T29 |
| R57 | Ver el progreso del cardio de forma útil | Pedido | T31 |
| R58 | Apuntar una sesión después de hecha | Pedido | T27 |
| R59 | «Apuntar cardio» en el inicio, sin abrir una sesión | Aceptado | T30 |
| R60 | Lista de sesiones hechas, y poder corregirlas y borrarlas | Propuesto | T27 |
| R61 | Nivel en las máquinas y desnivel fuera | Propuesto | T28, T29 |
| R62 | Ejercicios propios de cardio | Propuesto | T29 |
| R63 | Metas de cardio: minutos por semana y una marca | Propuesto | T31 |

## Correr fuera con mapa
| Id | Requisito | Origen | Tarea |
|---|---|---|---|
| R64 | Si se corre fuera, un mapa ocupa el sitio de los ejercicios | Pedido | T35 |
| R65 | Elegir la vista: calle, foto aérea y otras | Pedido | T34 |
| R66 | La ruta se dibuja en tiempo real con el GPS | Pedido | T33, T35 |
| R67 | Velocidad calculada sola | Pedido | T32, T35 |
| R68 | Al terminar: subida, bajada, ritmo por kilómetro y ritmo medio total | Pedido | T32, T36 |
| R69 | Que tenga mimo, con buenas pruebas automáticas y sin romper lo anterior | Pedido | T32 a T38 |
| R70 | Se graba con la pantalla apagada y sin cobertura | Propuesto | T33, T34 |
| R71 | Guardar el mapa de una zona para verlo sin cobertura | Propuesto | T34 |
| R72 | Las rutas solo están en el móvil y en el servidor propio | Propuesto | T37 |
| R73 | Mejores tiempos sacados de dentro de la ruta | Propuesto | T38 |
| R74 | Un tutorial en cada pantalla, que sale solo la primera vez y se puede saltar | Pedido | T39 |
| R75 | Volver a ver los tutoriales desde Ajustes | Propuesto | T39 |

## Decisiones por defecto
Se han tomado para poder avanzar. Cualquiera se puede cambiar antes de empezar su tarea.

| Decisión | Tarea |
|---|---|
| Los temas son los seis de Ogaspendio, más «Automático» | T07 |
| El fondo es la imagen original (Android la publica con licencia Apache 2.0), con una versión para cada tema. Las cifras del cronómetro van directamente sobre él, también en marcha: lo pidió el propietario tras probar la banda de color | T19, T20 |
| Estar sin conexión no cuenta como fallo: en el gimnasio es lo normal. Lo que falta por subir se ve en Ajustes → Cuenta | T20 |
| Con navegación por gestos, los botones de la música bajan hasta la franja de la rayita de Android, donde los toques pasan. Con los tres botones de Android no, porque los taparían | T22 |
| La animación de inicio dura menos de dos segundos, solo sale al abrir la app desde cero y se quita con el primer toque, que ya hace lo suyo. Con las animaciones quitadas en el móvil no sale | T23 |
| Los discos son planos y con los colores de la app: el propietario vio demasiado realistas los primeros | T23 |
| Al deshacer, el ejercicio vuelve a su puesto. Las series siguientes no lo mueven, y «Ordenar» sigue sirviendo para cambiar el orden a mano | T20 |
| Un ejercicio preparado recuerda lo último que se hizo en esa misma sesión, salvo que se cambie después. Así un día pesado y otro ligero del mismo ejercicio no se pisan | T13 |
| Al añadir ejercicios van primero los ya usados, de más a menos veces; las recomendaciones salen de los habituales, uno por músculo, empezando por el menos trabajado esa semana | T13 |
| En un grupo, la siguiente es la primera que falte de la vuelta en curso, aunque se salten días o se haga otra distinta. No depende del día de la semana | T14 |
| Se sigue un grupo a la vez; si no se elige, el primero. Borrar un grupo borra sus sesiones preparadas, nunca las hechas | T14 |
| Un músculo secundario cuenta media serie; la semana empieza el lunes | T15 |
| Un músculo falta si no tiene ni una serie en la semana, tampoco de paso. Si tiene pocas lo dice el análisis | T15, T18 |
| La semana suma lo hecho, la sesión que se prepara y las que quedan del grupo, sin contar las que ya no caben en los días que quedan | T15 |
| El aviso vigila once músculos principales; se cambian en Ajustes | T15 |
| El descanso es uno por ejercicio, no por serie | T09 |
| El histórico se conserva entero | T04 |
| Registrarse exige una invitación: un registro abierto dejaría crear cuentas a cualquiera que llegue al servidor. Vale 7 días si no se dice otra cosa, y una sola vez | T24 |
| La cuenta que ya había pasa a ser la administradora. Puede haber más de una, y siempre queda al menos una | T24 |
| Administrar pide la contraseña si hace más de 15 minutos que se puso, por si alguien coge un dispositivo abierto | T24 |
| Las contraseñas piden 10 caracteres y que no sean fáciles de adivinar, sin obligar a mezclar símbolos. Las que ya había siguen valiendo | T24 |
| Quien administra ve quién hay y cuándo entró, nunca lo que entrena. Si alguien olvida su contraseña, le da un enlace para que ponga otra | T24, T26 |
| Una sesión sin actividad durante cuatro horas se considera olvidada | T10 |
| La repetición máxima se estima con la fórmula de Epley, peso × (1 + repeticiones ÷ 30), y solo con series de 12 repeticiones o menos | T16 |
| Un dato antiguo se corrige desde su sesión, a la que se llega por la tabla de progreso. Desde la T27 no hace falta volver a ponerla en marcha | T16, T27 |
| Metas de tres tipos: marca en un ejercicio, sesiones por semana y series por músculo | T17 |
| Una marca se consigue una vez. Las metas semanales empiezan de cero cada lunes y cuentan las semanas conseguidas | T17 |
| La sesión en marcha no cuenta para las metas hasta que se termina | T17 |
| El objetivo inicial son 10 series por músculo y semana. Es una referencia (Schoenfeld, Ogborn y Krieger, 2017), no una regla, y se cambia en el propio análisis | T18 |
| El análisis usa las últimas cuatro semanas completas, de siete en siete días. Las semanas sin entrenar no bajan la media | T18 |
| Un ejercicio está estancado si en tres semanas y tres sesiones no mejora en nada: ni peso, ni repeticiones, ni volumen | T18 |
| Se avisa del desequilibrio cuando un lado, empujar o tirar, hace al menos la mitad más de series y la diferencia es de cuatro o más | T18 |
| Un grupo también se puede analizar tal como está preparado, sin esperar a tener datos | T18 |
| Al apuntar otro día vienen puestos ayer y la hora de la última sesión. La duración se deja vacía si no se sabe | T27 |
| «Volver a abrir» solo sale en las cuatro horas siguientes a terminar. Después se usa «Corregir», que no pone la sesión en marcha | T27 |
| Se admiten dos sesiones el mismo día, aunque se pisen las horas | T27 |
| Si hay tres datos en juego, se recalcula el tiempo o la velocidad, nunca la distancia escrita | T28, T29 |
| Hasta 30 vueltas de 10 tramos cada una | T28 |
| El cardio no cuenta para los músculos: diez minutos de cinta no son series de pierna, y taparían el aviso de lo que falta | T28 |
| Una sesión solo de cardio no cuenta para la meta de sesiones por semana: para eso está la de minutos | T28 |
| Andar, trotar y correr son ejercicios distintos, y la cinta y la calle también | T29 |
| El tramo fuerte es el más rápido de cada vuelta. Si no hay velocidad, el de más nivel | T31 |
| Los tiempos por distancia y las marcas de cardio cuentan solo lo hecho de seguido | T31 |
| La meta semanal propone 150 minutos, el mínimo que [recomienda la OMS](https://www.who.int/news-room/fact-sheets/detail/physical-activity) a ritmo moderado. Se puede cambiar | T31 |
| Los kilómetros a pie, en bici, remando y nadando no se suman entre sí | T31 |
| Se graba solo en la app de Android. La web enseña las rutas, pero un navegador no puede grabar con la pantalla apagada | T33 |
| El permiso de ubicación es «mientras se usa la app», nunca «siempre» | T33 |
| El mapa de calle es de [OpenFreeMap](https://openfreemap.org), la foto aérea es el [PNOA](https://pnoa.ign.es) del Instituto Geográfico Nacional y las alturas son de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Los tres son gratis y sin clave. Fuera de España no hay foto aérea | T34 |
| Quien sirve el mapa ve la dirección de internet del móvil y la zona que se mira, como en cualquier mapa. La ruta no se le envía | T34 |
| Al empezar a correr, el cronómetro vuelve a cero y va con la ruta | T35 |
| «Terminar» sale solo en pausa, para que no se pulse en el bolsillo | T35 |
| Un hueco sin señal se une en línea recta y se ve distinto | T32 |
| Una subida cuenta desde 2 m seguidos con barómetro y desde 10 m sin él, como hace [Strava](https://support.strava.com/hc/articles/115001294564) | T32 |
| Cada ruta se guarda aparte de las sesiones, como las fotos. Así una app anterior sigue sincronizando | T37 |
| Los tutoriales vistos se recuerdan en cada dispositivo, no en la cuenta: en uno nuevo salen otra vez | T39 |

## Descartado
- El cardio como una actividad aparte, fuera de la sesión.
- La lista de a qué minuto toca cambiar de tramo: no se depende del cronómetro.
- Medir series y descansos automáticamente.
- Cuadrados unidos con flechas cuando hay muchos ejercicios.
- Panel sin ningún desplazamiento.
- Aviso de músculos en cada sesión, sin contar la semana.
- Las cinco pantallas alternativas a la maqueta elegida.

La maqueta elegida está en `docs/maqueta/sesion.html`. Se abre con cualquier navegador; sus datos, música y dibujos son de ejemplo.
