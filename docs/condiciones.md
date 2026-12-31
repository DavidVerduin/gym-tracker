# Condiciones de cumplimiento

Lo que tiene que ser verdad para dar por hecha cada tarea y cada fase: **182 condiciones con prueba automática y 28 pruebas manuales**. Las manuales son solo las que ningún test puede sustituir; sus pasos están en `pruebas-manuales.md`.

- **Una tarea está terminada** cuando todas sus condiciones tienen un test en verde. Cada test lleva en el nombre el identificador de la condición, por ejemplo `T08-C3`, y el CI falla si falta alguno.
- **Una fase está cumplida** cuando sus tareas están fusionadas y sus pruebas manuales, hechas. El propietario ha pedido dejar las manuales para el final: las fases avanzan sin esperar por ellas, pero ninguna se da por cumplida hasta que se hagan.

| Dónde se prueba | Cómo |
|---|---|
| Reglas | Tests del código común, sin pantalla, también con miles de casos aleatorios |
| Servidor | Tests contra una base de datos real |
| Navegador | Recorridos completos en tamaño de móvil y de ordenador |
| Android | La APK instalada en un móvil emulado |
| CI | Comprobaciones de la imagen, la APK y el repositorio |

## Fase 1 · Viabilidad en el móvil

**Cumplida cuando:** el cronómetro no pierde el tiempo al cambiar de app o bloquear el móvil, y la música se controla sin abrir Spotify.

### T01 · Base: web, servidor, APK y CI · [#1](https://github.com/DavidVerduin/gym-tracker/issues/1)

| Id | Condición | Prueba automática |
|---|---|---|
| T01-C1 | `docker compose up`, sin configurar nada, enseña la web en el puerto 4600, con el contenedor sin privilegios y en solo lectura | CI: `scripts/smoke.sh` arranca la imagen y lo comprueba |
| T01-C2 | La APK se instala y abre la interfaz sin conexión | Android: el emulador la instala, activa el modo avión y la abre |
| T01-C3 | Una APK nueva se instala encima de la anterior sin perder los datos | Android: instala una versión, guarda un dato, instala la siguiente y lo busca |
| T01-C4 | Un test en rojo, o un PR sin resumen para la wiki, impide fusionar | CI: tests de `scripts/wiki.py` y consulta de la protección de `main` |
| T01-C5 | Cada condición automática de una tarea terminada tiene un test que la nombra | CI: `scripts/condiciones.py` |
| T01-C6 | El repositorio no contiene secretos, direcciones IP ni rutas del servidor | CI: búsqueda en cada PR con las reglas de la wiki |

### T02 · Cronómetro que sigue fuera de la app · [#2](https://github.com/DavidVerduin/gym-tracker/issues/2)

| Id | Condición | Prueba automática |
|---|---|---|
| T02-C1 | Con otra app delante o el móvil bloqueado, la notificación enseña el tiempo avanzando | Android: abre la barra de notificaciones, lee el tiempo dos veces y compara la diferencia |
| T02-C2 | Pausar, seguir y reiniciar desde la notificación hace lo mismo que en la app | Android: pulsa cada botón y compara los dos cronómetros |
| T02-C3 | Si Android cierra la app, al volver el tiempo es el correcto, con un segundo de margen como mucho | Android: cierra el proceso, espera y vuelve a abrir |
| T02-C4 | Cambiar la hora del móvil o reiniciarlo no estropea el tiempo | Reglas: relojes simulados con saltos y reinicios |
| T02-C5 | Sin permiso de notificaciones, la app lo explica y el cronómetro sigue funcionando dentro | Android: quita el permiso y repite el recorrido |
| T02-C6 | En la web, al volver a la pestaña el tiempo es correcto | Navegador: reloj simulado con la pestaña oculta |

### T03 · Control de la música desde la app · [#3](https://github.com/DavidVerduin/gym-tracker/issues/3)

| Id | Condición | Prueba automática |
|---|---|---|
| T03-C1 | Se ve lo que suena y los cuatro botones lo controlan | Android: una app de música de prueba recibe cada orden |
| T03-C2 | Funciona sin conexión, sin cuenta y sin claves | Android: el mismo recorrido en modo avión |
| T03-C3 | Con dos apps de música abiertas, controla la que está sonando | Android: dos reproductores de prueba |
| T03-C4 | Sin permiso, explica cómo darlo, ofrece «Abrir Spotify» y el resto de la app no se resiente | Android: recorrido con el permiso quitado |
| T03-C5 | Nunca lee ni guarda el contenido de las notificaciones | Android: un test falla si el servicio implementa su lectura |

### Pruebas manuales de la fase 1 · [#19](https://github.com/DavidVerduin/gym-tracker/issues/19)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M1.1 | Instalar la APK | Se abre y enseña el cronómetro. |
| M1.2 | Diez minutos en otra app | La diferencia con el otro reloj es de un segundo como mucho y la notificación no ha desaparecido. |
| M1.3 | Pausar y reiniciar con el móvil bloqueado | La app marca lo mismo que la notificación. |
| M1.4 | Dar el permiso de la música | La app enseña lo que está sonando. |
| M1.5 | Controlar Spotify | Cada botón responde en un segundo y el título siempre es el correcto. |

## Fase 2 · Datos que no se pierden

**Cumplida cuando:** lo apuntado sin conexión en un dispositivo aparece en el otro al reconectar, sin duplicados ni pérdidas.

### T04 · Motor de datos del dispositivo · [#4](https://github.com/DavidVerduin/gym-tracker/issues/4)

| Id | Condición | Prueba automática |
|---|---|---|
| T04-C1 | Cerrar la app a mitad de un guardado no deja datos a medias | Reglas: corta el guardado en cada paso posible |
| T04-C2 | Dos dispositivos que cambian cosas sin conexión acaban iguales, en cualquier orden | Reglas: miles de casos aleatorios |
| T04-C3 | Una serie apuntada en el móvil y otra en la web, en el mismo ejercicio, se conservan las dos | Reglas: caso concreto y variantes aleatorias |
| T04-C4 | Cualquier cambio se deshace y deja todo como estaba | Reglas: aplica y deshace operaciones aleatorias |
| T04-C5 | Un valor imposible, como un peso negativo o media repetición, se rechaza | Reglas: valores límite de cada campo |

### T05 · Servidor: cuenta, sincronización y copias · [#5](https://github.com/DavidVerduin/gym-tracker/issues/5)

| Id | Condición | Prueba automática |
|---|---|---|
| T05-C1 | Enviar lo mismo dos veces, por ejemplo tras un corte, no duplica nada | Servidor: repite envíos y pierde respuestas a propósito |
| T05-C2 | Una cuenta nunca ve ni cambia datos de otra | Servidor: intenta cada petición con la cuenta equivocada |
| T05-C3 | La llave de un dispositivo retirado deja de valer al momento, y lo pendiente no se pierde | Servidor: retira la llave con cambios en la cola |
| T05-C4 | Solo aceptan cambios la web propia y la APK, con límite de intentos de contraseña | Servidor: orígenes ajenos y contraseñas en serie |
| T05-C5 | «N por subir» llega a cero solo cuando el servidor lo confirma | Navegador: corta la red antes de la confirmación |
| T05-C6 | Una copia se restaura en un contenedor nuevo con todos los datos | CI: copia, borra, restaura y compara |

### T06 · Catálogo de ejercicios con imagen · [#6](https://github.com/DavidVerduin/gym-tracker/issues/6)

| Id | Condición | Prueba automática |
|---|---|---|
| T06-C1 | Cada ejercicio tiene nombre en español sin repetir, al menos un músculo principal y una forma de medir | Reglas: recorre el catálogo entero |
| T06-C2 | Se encuentra un ejercicio sin escribir tildes, por músculo o por material | Reglas: búsquedas de ejemplo con su resultado |
| T06-C3 | Un ejercicio propio con foto, creado sin conexión, aparece en el otro dispositivo al reconectar | Navegador: dos navegadores y un corte de red |
| T06-C4 | Ni el repositorio ni la imagen de Docker contienen fotos de la base externa | CI: busca en ambos |
| T06-C5 | Sin fotos descargadas, cada ejercicio enseña un dibujo de su grupo muscular | Navegador: recorrido con la carpeta vacía |
| T06-C6 | Si se corta la descarga de fotos, repetirla continúa donde estaba | CI: servidor de prueba que falla a la mitad |

### Pruebas manuales de la fase 2 · [#20](https://github.com/DavidVerduin/gym-tracker/issues/20)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M2.1 | Activar HTTPS en Tailscale | La dirección de la app abre con candado. Sirve también para Ogaspendio. |
| M2.2 | Sincronizar con cobertura real | El contador llega a cero y el ejercicio sale en el ordenador una sola vez. |
| M2.3 | Revisar los nombres en español | Encuentras todos los tuyos a la primera. |
| M2.4 | Ver las fotos | Reconoces cada uno sin leer el nombre. |

## Fase 3 · La sesión en el gimnasio

**Cumplida cuando:** haces un entrenamiento real completo sin salir de la app y sin cobertura. **Desde aquí ya se puede usar a diario.**

### T07 · Base visual y temas de colores · [#7](https://github.com/DavidVerduin/gym-tracker/issues/7)

| Id | Condición | Prueba automática |
|---|---|---|
| T07-C1 | El tema elegido se mantiene al cerrar y llega a los demás dispositivos | Navegador: elige, recarga y mira en otro navegador |
| T07-C2 | «Automático» sigue el modo claro u oscuro del móvil | Navegador: cambia el modo del sistema con la app abierta |
| T07-C3 | Todos los textos se leen bien en los seis temas (contraste AA) | Reglas: calcula el contraste de cada par de colores |
| T07-C4 | El nombre del ejercicio se lee sobre cualquier foto | Navegador: mide el contraste con una foto blanca, el peor caso |
| T07-C5 | Cada pantalla cumple accesibilidad, con botones de 44 px y texto al 200 % sin cortes | Navegador: comprobación común a todas las pantallas |

### T08 · Panel de sesión · [#8](https://github.com/DavidVerduin/gym-tracker/issues/8)

| Id | Condición | Prueba automática |
|---|---|---|
| T08-C1 | Al desplazar la lista, el cronómetro y la música no se mueven | Navegador: móviles de 360×640, 393×852 y 412×915 |
| T08-C2 | El tiempo ocupa al menos tres cuartas partes del ancho | Navegador: mide las cifras en los tres tamaños |
| T08-C3 | Un solo toque apunta la siguiente serie, con el peso y las repeticiones de la última vez | Navegador: cuenta los toques y revisa lo guardado |
| T08-C4 | «Deshacer» deja la sesión exactamente como estaba | Navegador: compara los datos de antes y después |
| T08-C5 | Con 2 series de 4, el borde está a la mitad; completo, cambia de color y añade una marca | Navegador: mide el borde en cada paso |
| T08-C6 | El orden nuevo se conserva al cerrar y en el otro dispositivo | Navegador: ordena, recarga y compara |
| T08-C7 | Apuntar una serie no toca el cronómetro, y reiniciarlo no toca las series ni la duración de la sesión | Navegador: compara ambos antes y después |

### T09 · Ficha para apuntar el ejercicio · [#9](https://github.com/DavidVerduin/gym-tracker/issues/9)

| Id | Condición | Prueba automática |
|---|---|---|
| T09-C1 | Con la ficha abierta se siguen viendo el cronómetro y la música | Navegador: los tres tamaños de móvil |
| T09-C2 | Un ejercicio completo igual que la última vez se apunta en tres toques como mucho | Navegador: cuenta los toques |
| T09-C3 | «Todas» cambia todas las series; un número, solo esa | Navegador: cambia y compara cada serie |
| T09-C4 | Se puede escribir «57,5» o «57.5» y se guarda lo mismo; un texto sin sentido no borra lo que había | Navegador: escribe valores válidos y no válidos |
| T09-C5 | Una plancha pide segundos, y una dominada no obliga a poner peso | Navegador: un ejercicio de cada tipo |
| T09-C6 | El histórico enseña las últimas sesiones de ese ejercicio, de la más nueva a la más antigua | Navegador: datos preparados con resultado conocido |

### T10 · Empezar, terminar y recuperar la sesión · [#10](https://github.com/DavidVerduin/gym-tracker/issues/10)

| Id | Condición | Prueba automática |
|---|---|---|
| T10-C1 | Cerrar la app en cualquier momento y volver deja la misma sesión, con las mismas series y el mismo tiempo | Navegador: cierra tras cada paso del recorrido |
| T10-C2 | Al terminar, el resumen dice la duración, lo hecho y lo que quedó sin hacer, y lo no hecho no cuenta | Navegador: sesión a medias con resultado conocido |
| T10-C3 | Una sesión terminada por error se vuelve a abrir como estaba | Navegador: termina, reabre y compara |
| T10-C4 | Solo hay una sesión en marcha, y se ve igual en los dos dispositivos | Navegador: dos navegadores a la vez |
| T10-C5 | Una sesión olvidada no se guarda con horas de más | Reglas: reloj simulado |

### T11 · Sesión completa dentro de la APK · [#11](https://github.com/DavidVerduin/gym-tracker/issues/11)

| Id | Condición | Prueba automática |
|---|---|---|
| T11-C1 | El panel y la notificación marcan siempre el mismo tiempo | Android: lee los dos tras pausar, seguir y reiniciar desde cada lado |
| T11-C2 | La pantalla no se apaga durante la sesión y vuelve a lo normal al terminar | Android: consulta el estado de la ventana al sistema |
| T11-C3 | Una sesión entera en modo avión, con imágenes y saliendo a otra app, llega completa al servidor al volver la red | Android: recorrido completo de principio a fin |
| T11-C4 | «Atrás» cierra la ficha, no la app, y nunca pierde lo apuntado | Android: pulsa «Atrás» en cada pantalla |
| T11-C5 | Sin nada sonando, la barra de música lo dice y ofrece abrir Spotify | Android: panel sin reproductor activo |

### T12 · Instalar y actualizar · [#12](https://github.com/DavidVerduin/gym-tracker/issues/12)

| Id | Condición | Prueba automática |
|---|---|---|
| T12-C1 | La web instalada se abre sin conexión | Navegador: instala, corta la red y recarga |
| T12-C2 | Cada fusión publica una APK con número de versión mayor y firmada con la clave de siempre | CI: verifica la firma y la versión antes de publicar |
| T12-C3 | La app avisa de la versión nueva, pero nunca con una sesión en marcha | Navegador: servidor de prueba con versión superior |
| T12-C4 | Una APK antigua sincroniza con un servidor nuevo, o pide actualizar sin perder lo pendiente | Servidor: envíos grabados de cada versión publicada |

### T19 · Fondo de la app · [#27](https://github.com/DavidVerduin/gym-tracker/issues/27)

| Id | Condición | Prueba automática |
|---|---|---|
| T19-C1 | El fondo se ve en todas las pantallas, cubre móvil y PC, y no se mueve al desplazar la lista | Navegador: recorre las pantallas en varios tamaños y desplaza la lista |
| T19-C2 | Los textos que van sobre el fondo se leen bien (contraste AA) en todos los temas | Navegador: mide el contraste con el punto más desfavorable de la imagen |
| T19-C3 | El fondo se ve sin conexión desde la primera vez en la APK | Móvil: instala, activa el modo avión y abre |
| T19-C4 | El fondo no pesa más de 200 KB | Reglas: mide los ficheros que se publican |

### T20 · Panel de sesión: cambios tras usarlo · [#48](https://github.com/DavidVerduin/gym-tracker/issues/48)

| Id | Condición | Prueba automática |
|---|---|---|
| T20-C1 | Encima del cronómetro no hay nada salvo un aviso si falla la sincronización, y estar sin conexión no es un fallo | Navegador: recorre cada estado de la sincronización |
| T20-C2 | Al apuntar la primera serie de un ejercicio, desde la lista o desde su ficha, pasa detrás del último terminado y la lista lo enseña el primero | Reglas: órdenes de ejemplo. Navegador: mide dónde queda |
| T20-C3 | Al completar un ejercicio, la lista enseña el primero el siguiente sin terminar | Navegador: completa desde la lista y desde la ficha |
| T20-C4 | «Deshacer» devuelve también el orden, y tocar dos veces seguidas «+1» nunca apunta en otro ejercicio | Navegador: compara los datos y toca dos veces en el mismo punto |
| T20-C5 | Un aviso se quita deslizándolo a la izquierda o a la derecha, por deprisa que sea, sin deshacer nada; si se suelta cerca, vuelve a su sitio | Navegador y Android: arrastra en los dos sentidos, y en 1 ms |
| T20-C6 | Detrás del cronómetro se ve el mismo fondo parado que en marcha, en todos los temas | Navegador: compara capturas |
| T20-C7 | Sin una sesión en marcha no hay barra de música | Navegador: antes de empezar, durante la sesión y al terminar |

### T21 · Avance de la canción en la barra de música · [#49](https://github.com/DavidVerduin/gym-tracker/issues/49)

| Id | Condición | Prueba automática |
|---|---|---|
| T21-C1 | La línea está donde va la canción, avanza mientras suena y se para en pausa | Navegador: reloj simulado. Android: un reproductor de prueba |
| T21-C2 | Si se salta a otro punto o cambia la canción, la línea va allí | Android: un reproductor de prueba |
| T21-C3 | A la izquierda no se ve el fondo y a la derecha sí, y los textos se leen bien (contraste AA) en todos los temas | Reglas: contraste con cada tono del fondo. Navegador: mide los colores |
| T21-C4 | Si no se sabe cuánto dura lo que suena, como en una radio, la barra se queda como antes, sin línea | Navegador: una canción sin duración |
| T21-C5 | Android solo avisa a la interfaz cuando algo cambia, no con cada avance de la canción | Kotlin: avisos de ejemplo |

### T22 · Barra de música más baja · [#52](https://github.com/DavidVerduin/gym-tracker/issues/52)

| Id | Condición | Prueba automática |
|---|---|---|
| T22-C1 | Con navegación por gestos, la barra de música deja el mismo espacio encima y debajo de los botones y llega al borde de la pantalla | Navegador: mide los huecos. Android: mide los huecos en la pantalla entera |
| T22-C2 | Con los tres botones de Android, los de la música quedan por encima y se pueden tocar | Navegador: mide los huecos. Android: cambia el tipo de navegación y los compara |

### T23 · Animación de inicio · [#53](https://github.com/DavidVerduin/gym-tracker/issues/53)

| Id | Condición | Prueba automática |
|---|---|---|
| T23-C1 | La mancuerna empieza cerrada con cuatro discos, se abre con tres a cada lado y OGAGYM justo en el hueco, y gira 90° en sentido horario. Cada disco crece hasta ocupar el sitio de una pieza de la app: los de la izquierda, arriba; los de la derecha, abajo | Navegador: para la animación en cada paso y mide las piezas |
| T23-C2 | En cualquier momento de la animación, con la app ya cargada, el primer toque hace lo suyo en ella y la animación se quita | Navegador: toca en varios momentos. Android: con el dedo |
| T23-C3 | La app arranca y carga igual con la animación que sin ella, y se puede usar entera aunque la animación se quede congelada | Navegador: la congela en el primer instante y usa la app |
| T23-C4 | Si la app tarda, no arranca o falla la propia animación, esta se quita sola en menos de cinco segundos | Navegador: provoca cada fallo |
| T23-C5 | Sale al abrir la app desde cero, y no al volver a ella, aunque Android la hubiera cerrado por falta de memoria | Navegador: recarga. Android: cambia de app, la cierra el sistema y la cierra el usuario |
| T23-C6 | Con «quitar animaciones» en el móvil no sale. El lector de pantalla no la lee, no cambia el foco y cualquier tecla la quita | Navegador: ajustes del sistema, teclado y árbol de accesibilidad |
| T23-C7 | Solo mueve lo que el móvil anima sin pasar por el hilo de la app (posición, giro, tamaño y transparencia), y al acabar no deja nada: ni elementos, ni animaciones, ni escuchas | Navegador: revisa todas las animaciones y la página al terminar |
| T23-C8 | La app se llama Ogagym en todo lo que se ve, y sigue actualizándose sobre la que ya está instalada | CI: busca el nombre anterior. Android: nombre instalado y actualización |
| T23-C9 | El icono con el que Android abre la app tiene los discos del mismo tamaño, sitio y color que el primer instante de la animación | CI: compara las medidas de los dos dibujos |

### Pruebas manuales de la fase 3 · [#21](https://github.com/DavidVerduin/gym-tracker/issues/21)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M3.1 | Un entrenamiento real entero | No has tenido que abrir otra app para entrenar y todo lo hecho está apuntado. |
| M3.2 | Leer el cronómetro de lejos | Lees el tiempo. |
| M3.3 | Sesión sin cobertura | Se ven las imágenes, y al reconectar todo aparece en la web. |
| M3.4 | Batería | Gasta un 15 % como mucho. |
| M3.5 | Lector de pantalla | Se entiende qué se ha apuntado sin mirar. |
| M3.6 | Actualizar encima | Conserva los datos, la cuenta y los permisos. |
| M3.7 | Cuenta de distribución limitada | La APK se instala sin avisos de desarrollador sin verificar. |

## Fase 4 · Preparar la semana

**Cumplida cuando:** preparas tu semana real y el aviso de grupos que faltan acierta.

### T13 · Preparar una sesión · [#13](https://github.com/DavidVerduin/gym-tracker/issues/13)

| Id | Condición | Prueba automática |
|---|---|---|
| T13-C1 | Los ejercicios ya usados salen antes que las recomendaciones | Reglas: historial preparado con orden conocido |
| T13-C2 | Las recomendaciones empiezan por los grupos menos trabajados esta semana | Reglas: semanas de ejemplo |
| T13-C3 | Un ejercicio ya hecho entra con las series, el peso y las repeticiones de la última vez | Navegador: lo añade y revisa los valores |
| T13-C4 | Una sesión solo aparece como «lista sin conexión» cuando tiene todas sus imágenes | Navegador: corta la red a mitad de la descarga |
| T13-C5 | Lo preparado en el ordenador se empieza en el móvil | Navegador: dos navegadores |
| T13-C6 | Cambiar una sesión preparada no altera las ya hechas | Reglas: compara el histórico antes y después |

### T14 · Grupos de sesiones · [#14](https://github.com/DavidVerduin/gym-tracker/issues/14)

| Id | Condición | Prueba automática |
|---|---|---|
| T14-C1 | Al empezar propone la siguiente del grupo | Reglas: secuencias de ejemplo |
| T14-C2 | Hacer otra distinta, o saltarse una semana, no descoloca el orden | Reglas: secuencias con saltos |
| T14-C3 | Borrar un grupo no borra las sesiones hechas con él | Reglas: borra y compara el histórico |
| T14-C4 | Crear un grupo de tres sesiones a partir de otras ya hechas no obliga a repetir ningún dato | Navegador: recorrido completo |

### T15 · Mapa muscular y aviso semanal · [#15](https://github.com/DavidVerduin/gym-tracker/issues/15)

| Id | Condición | Prueba automática |
|---|---|---|
| T15-C1 | Los 17 músculos del catálogo tienen su zona en el dibujo | Reglas: recorre todos los músculos |
| T15-C2 | Añadir o quitar un ejercicio cambia los colores al momento, y el texto dice lo mismo | Navegador: compara dibujo, texto y cuenta |
| T15-C3 | La cuenta semanal es correcta, también en domingo a medianoche y con el cambio de hora | Reglas: semanas de ejemplo y fechas límite |
| T15-C4 | Al aceptar, el aviso nombra los grupos que faltan y deja continuar con un toque | Navegador: semana incompleta con resultado conocido |
| T15-C5 | El lunes, con el resto de la semana ya planificada, no avisa de lo que harás otro día | Reglas: grupo Empuje, Tirón y Pierna día a día |
| T15-C6 | Con la semana completa no sale ningún aviso | Navegador: semana completa |

### Pruebas manuales de la fase 4 · [#22](https://github.com/DavidVerduin/gym-tracker/issues/22)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M4.1 | Preparar tu semana | Está todo y no has tenido que repetir ningún dato en el móvil. |
| M4.2 | El aviso acierta | No avisa de nada que ya tuvieras previsto ni se calla algo que faltaba. |
| M4.3 | Entender el dibujo | Coincides con el texto. |

## Fase 5 · Progreso y calidad

**Cumplida cuando:** los números coinciden con los calculados a mano y las observaciones te resultan útiles.

### T16 · Progreso por ejercicio · [#16](https://github.com/DavidVerduin/gym-tracker/issues/16)

| Id | Condición | Prueba automática |
|---|---|---|
| T16-C1 | Peso máximo, volumen y repetición máxima estimada salen exactos | Reglas: casos calculados a mano |
| T16-C2 | La estimación dice que lo es y no se calcula con más de 12 repeticiones | Reglas: series en el límite |
| T16-C3 | Corregir una serie antigua corrige la gráfica | Navegador: cambia un dato y compara |
| T16-C4 | Con tres años de datos, la pantalla abre en menos de un segundo | Navegador: unas 450 sesiones generadas |
| T16-C5 | La gráfica también se puede leer como tabla | Navegador: comprobación de accesibilidad |

### T17 · Metas · [#17](https://github.com/DavidVerduin/gym-tracker/issues/17)

| Id | Condición | Prueba automática |
|---|---|---|
| T17-C1 | El avance de cada tipo de meta se calcula solo a partir de lo apuntado | Reglas: casos de cada tipo |
| T17-C2 | Al cumplirla queda la fecha, y sale en el resumen de la sesión | Navegador: sesión que la cumple |
| T17-C3 | Si se deshace la serie que la cumplió, vuelve a estar pendiente | Reglas: cumple, deshace y compara |
| T17-C4 | Una meta vencida se puede ampliar o cerrar, sin borrar lo conseguido | Navegador: reloj simulado |

### T18 · Análisis de calidad · [#18](https://github.com/DavidVerduin/gym-tracker/issues/18)

| Id | Condición | Prueba automática |
|---|---|---|
| T18-C1 | Cada observación sale cuando debe y no sale cuando no debe | Reglas: semanas de ejemplo con sus observaciones esperadas |
| T18-C2 | Con menos de dos semanas de datos lo dice, en lugar de sacar conclusiones | Reglas: historial corto |
| T18-C3 | Usa la misma cuenta de series que el mapa muscular | Reglas: un test falla si hay dos cálculos |
| T18-C4 | Cambiar el objetivo de series cambia el análisis, y el valor inicial explica de dónde sale | Navegador: cambia el ajuste y compara |

### Pruebas manuales de la fase 5 · [#23](https://github.com/DavidVerduin/gym-tracker/issues/23)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M5.1 | Los números cuadran | Coinciden. |
| M5.2 | El análisis sirve de algo | Ninguna equivocada y al menos la mitad útiles. |
| M5.3 | Una meta de verdad | El avance ha sido correcto y el aviso ha salido al terminar la sesión. |

## Fase 6 · Cuentas de la casa

**Cumplida cuando:** alguien de tu casa crea su cuenta con tu invitación y entrena con ella, sin que toques el servidor.

### T24 · Cuentas en el servidor: administrador, invitaciones y registro · [#57](https://github.com/DavidVerduin/gym-tracker/issues/57)

| Id | Condición | Prueba automática |
|---|---|---|
| T24-C1 | Registrarse exige una invitación. Cada una caduca y vale una sola vez, también si se usa dos veces a la vez; si el registro falla, la invitación sigue valiendo | Servidor: registros a la vez, caducados y con datos malos |
| T24-C2 | Al actualizar, la primera cuenta pasa a ser administradora sin perder nada ni tener que volver a entrar. En un servidor nuevo, también lo es | Servidor: parte de una base de la versión anterior |
| T24-C3 | Solo una cuenta administradora gestiona las demás, y tiene que haber puesto su contraseña en los últimos 15 minutos | Servidor: cada petición con una cuenta normal, sin cuenta y sin confirmar |
| T24-C4 | Nunca queda el servidor sin nadie que lo administre | Servidor: intenta bloquear, borrar y quitar a la última, también a la vez |
| T24-C5 | Bloquear una cuenta corta el acceso de todos sus dispositivos al momento, y desbloquearla no pierde nada. Borrarla elimina todo lo suyo y nada de las demás | Servidor: dos cuentas con datos, y cambios sin subir en el dispositivo |
| T24-C6 | Una contraseña nueva tiene 10 caracteres o más y no es fácil de adivinar. Las guardadas con el cifrado anterior siguen valiendo y se refuerzan al entrar | Reglas: contraseñas buenas y malas. Servidor: una cuenta antigua |
| T24-C7 | Una contraseña olvidada se cambia con un enlace de un solo uso que cierra los demás dispositivos. Quien administra nunca la ve | Servidor: recorrido entero y qué contesta cada petición |
| T24-C8 | Probar códigos o contraseñas en serie tiene límite en todas las entradas | Servidor: intentos seguidos en cada una |
| T24-C9 | La orden del servidor pide decir qué se quiere hacer, y crear una cuenta que ya existe no le cambia la contraseña | Servidor: cada orden, también mal escrita |

### T25 · Entrar o crear una cuenta desde la app · [#58](https://github.com/DavidVerduin/gym-tracker/issues/58)

| Id | Condición | Prueba automática |
|---|---|---|
| T25-C1 | Se puede elegir entre entrar y crear una cuenta. Al crearla ya se está dentro, y lo apuntado sin cuenta se sube a ella | Navegador: apunta sin cuenta, se registra y lo busca en otro dispositivo |
| T25-C2 | Sin cuenta todo sigue igual: se entrena entero y nada pide registrarse | Navegador: una sesión completa sin cuenta y sin una sola petición de entrar |
| T25-C3 | El enlace de la invitación rellena el código, y en la app también la dirección, tanto si se pega como si se abre desde la web. La dirección se puede escribir a mano | Navegador: enlace, pegado y a mano. Android: abre el enlace con la app cerrada y abierta |
| T25-C4 | Si algo está mal (invitación gastada, usuario cogido, contraseña floja) se dice cuál es el problema sin borrar lo escrito | Navegador: provoca cada caso |
| T25-C5 | Con un enlace de contraseña nueva se pone otra y se entra, sin perder lo que hubiera por subir en el dispositivo | Navegador: recorrido entero con un cambio pendiente |
| T25-C6 | Las pantallas caben en un móvil pequeño, se usan con teclado y lector de pantalla, y los gestores de contraseñas las entienden | Navegador: tamaños, accesibilidad y tipo de cada campo |

### T26 · Administrar cuentas e invitar · [#59](https://github.com/DavidVerduin/gym-tracker/issues/59)

| Id | Condición | Prueba automática |
|---|---|---|
| T26-C1 | Solo la ve quien administra, y vuelve a pedir la contraseña si hace más de 15 minutos que la puso | Navegador: con una cuenta normal, una administradora y pasado el plazo |
| T26-C2 | Invitar da un enlace y un QR que dicen lo mismo. Se puede cambiar la dirección que llevan, por si la de casa y la de fuera son distintas | Navegador: lee el QR con un lector y lo compara |
| T26-C3 | El recorrido completo funciona: una persona invita, la otra crea su cuenta con el enlace, aparece en la lista y cada una ve solo lo suyo | Navegador: dos dispositivos a la vez |
| T26-C4 | Desde la app se puede cambiar el nombre, dar y quitar la administración, bloquear, desbloquear, borrar y dar una contraseña nueva. Borrar pide escribir el nombre | Navegador: cada acción y lo que nota la otra persona |
| T26-C5 | Las invitaciones sin usar se ven con su fecha, y anular una hace que su enlace deje de valer | Navegador: la anula e intenta usarla |
| T26-C6 | Copiar y compartir funcionan en el móvil, y todo cabe y se usa con teclado y lector de pantalla | Navegador: tamaños y accesibilidad. Android: comparte de verdad |

### Pruebas manuales de la fase 6 · [#56](https://github.com/DavidVerduin/gym-tracker/issues/56)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M6.1 | Invitar a alguien de casa | Crea su cuenta sin que le expliques nada y ve la app vacía, sin tus datos. |
| M6.2 | Olvidar la contraseña | Entra con la nueva, la antigua ya no vale y no ha perdido nada. |

## Fase 7 · Cardio y sesiones de otro día

**Cumplida cuando:** apuntas tus dos formas de hacer cardio y una sesión de otro día sin pararte a pensar cómo, y ves si mejoras.

### T27 · Apuntar y corregir una sesión de otro día · [#65](https://github.com/DavidVerduin/gym-tracker/issues/65)

| Id | Condición | Prueba automática |
|---|---|---|
| T27-C1 | Una sesión de otro día se guarda en su fecha y cuenta ahí: progreso, metas, semana, músculos y vuelta del grupo | Reglas: las mismas sesiones apuntadas en su momento y después dan lo mismo. Navegador: la apunta y la busca en cada pantalla |
| T27-C2 | Apuntarla no toca el cronómetro, ni la música, ni la sesión en marcha si la hay | Navegador: con una sesión en marcha y el reloj corriendo |
| T27-C3 | Se parte de una vacía, una preparada o una ya hecha, y cada ejercicio sale con lo de la última vez anterior a ese día | Reglas: historial con sesiones antes y después de la fecha |
| T27-C4 | «Todo hecho» apunta de un toque todas las series previstas, y se puede deshacer | Navegador: lo pulsa, corrige una serie y deshace |
| T27-C5 | No admite un día futuro. La duración es opcional: si no se pone, el resumen no inventa ninguna | Reglas: fechas en el límite y cambio de hora. Navegador: sin duración |
| T27-C6 | Cerrar la app a medias no pierde nada, y salir sin apuntar nada no deja una sesión vacía | Navegador: cierra tras cada paso |
| T27-C7 | Una sesión antigua se corrige sin ponerla en marcha y conserva su duración. «Volver a abrir» queda para la que se acaba de terminar | Navegador: corrige una de hace tres días |
| T27-C8 | Todas las sesiones hechas salen en una lista, de la más nueva a la más antigua, y se puede borrar cualquiera y deshacerlo | Navegador: tres años de sesiones en menos de un segundo, borra una y la recupera |
| T27-C9 | Las pantallas caben en un móvil pequeño y se usan con teclado y lector de pantalla | Navegador: tamaños y accesibilidad |

### T28 · Datos y cuentas del cardio · [#66](https://github.com/DavidVerduin/gym-tracker/issues/66)

| Id | Condición | Prueba automática |
|---|---|---|
| T28-C1 | Con dos de estos tres datos, distancia, tiempo y velocidad, sale el tercero. Con uno solo también vale | Reglas: casos calculados a mano y miles aleatorios |
| T28-C2 | 4 vueltas de 7:30 a 10 km/h y 2:30 a 12 km/h son 40:00, 7 km y 10,5 km/h de media. Cada vuelta puede ser distinta | Reglas: ese caso y otros con vueltas cambiadas |
| T28-C3 | Velocidad, ritmo por kilómetro, por 500 m y por 100 m son el mismo dato: pasar de uno a otro no lo cambia | Reglas: ida y vuelta con miles de valores |
| T28-C4 | Cada tipo de cardio admite solo sus datos, y el servidor rechaza los imposibles | Reglas y servidor: valores en el límite |
| T28-C5 | Si dos dispositivos apuntan sin conexión vueltas del mismo ejercicio, se conservan todas | Servidor: dos dispositivos a la vez |
| T28-C6 | El cardio no suma series en ningún músculo, y una sesión solo de cardio no cuenta para la meta de sesiones por semana | Reglas: mapa, aviso, recomendaciones, análisis y metas, con cardio y sin él |
| T28-C7 | Una app más nueva que el servidor espera sin perder nada, y una más antigua pide actualizarse y conserva lo pendiente | Navegador: un servidor de cada versión |

### T29 · Cardio en la sesión · [#67](https://github.com/DavidVerduin/gym-tracker/issues/67)

| Id | Condición | Prueba automática |
|---|---|---|
| T29-C1 | Cada tipo pide solo lo suyo: la cinta, inclinación; correr fuera, ritmo y desnivel; la bici estática y la elíptica, nivel; el remo, ritmo por 500 m | Navegador: un ejercicio de cada tipo |
| T29-C2 | De seguido, al poner dos datos el tercero se rellena solo y se distingue de lo escrito. La distancia escrita nunca cambia sola, y con un dato basta | Navegador: todas las combinaciones, también al borrar uno |
| T29-C3 | Por intervalos se define una vuelta con sus tramos y cuántas son. «+1» apunta una entera, y se puede corregir una sin tocar las demás | Navegador: «4 × (7:30 a 10 + 2:30 a 12)» desde cero, con el total a la vista |
| T29-C4 | En la lista se comporta como un ejercicio más: «+1», borde, orden, salto al siguiente y «Deshacer» | Navegador: una sesión con pesas y cardio mezclados |
| T29-C5 | Al repetirlo sale como la última vez, con su forma y sus datos. También en sesiones preparadas y grupos | Navegador: alterna las dos formas en varias sesiones |
| T29-C6 | Se puede crear un cardio propio, con su tipo y su foto | Navegador: lo crea sin conexión y lo ve en otro dispositivo |
| T29-C7 | Todo se apunta con el cronómetro parado, y nada pide ponerlo en marcha | Navegador: un entrenamiento entero de cardio sin tocar el reloj |
| T29-C8 | Las pesas se quedan como estaban, y ninguna de las pantallas que ya había falla con cardio | Navegador: las pruebas anteriores y un repaso de todas las pantallas con datos de cardio |
| T29-C9 | Los que no tienen foto llevan un dibujo de su tipo. La ficha cabe en un móvil pequeño y se usa con teclado y lector de pantalla | Navegador: tamaños y accesibilidad. Servidor: descarga de las fotos |

### T30 · Apuntar cardio desde el inicio · [#68](https://github.com/DavidVerduin/gym-tracker/issues/68)

| Id | Condición | Prueba automática |
|---|---|---|
| T30-C1 | Apuntar lo mismo que la última vez cuesta tres toques desde el inicio | Navegador: cuenta los toques |
| T30-C2 | Se guarda ya terminado, con el día de hoy si no se cambia, y con la duración del propio cardio si se sabe | Navegador: hoy, ayer y sin tiempo |
| T30-C3 | No toca el cronómetro ni la sesión en marcha, y no enseña la música | Navegador: con una sesión en marcha |
| T30-C4 | Se corrige, se cambia de día y se borra como cualquier otra sesión | Navegador: recorrido entero |
| T30-C5 | Funciona sin conexión y llega al otro dispositivo al recuperarla | Navegador: dos navegadores |
| T30-C6 | Cabe en un móvil pequeño y se usa con teclado y lector de pantalla | Navegador: tamaños y accesibilidad |

### T31 · Progreso y metas de cardio · [#69](https://github.com/DavidVerduin/gym-tracker/issues/69)

| Id | Condición | Prueba automática |
|---|---|---|
| T31-C1 | Las dos formas nunca se mezclan en una gráfica | Reglas: historial con las dos |
| T31-C2 | Velocidad media, distancia, velocidad del tramo fuerte y tiempo a ese ritmo salen exactos | Reglas: casos calculados a mano |
| T31-C3 | El mejor tiempo en una distancia solo sale de salidas igual de largas o más, y dice que está calculado a ritmo medio | Reglas: salidas justo por debajo y por encima |
| T31-C4 | La inclinación o el nivel se ven junto a la velocidad. Lo que no tiene distancia se sigue por tiempo y nivel | Navegador: cinta con cuesta, elíptica y comba |
| T31-C5 | La semana suma minutos y días, y los kilómetros por separado a pie, en bici, remando y nadando. Si a un cardio le falta el tiempo, lo dice | Reglas: semanas de ejemplo con datos incompletos |
| T31-C6 | Las metas se cumplen cuando toca, también con un cardio apuntado otro día | Reglas: en el límite y con fechas pasadas |
| T31-C7 | Corregir o borrar un cardio antiguo cambia todo lo que sale de él | Navegador: cambia un dato y compara |
| T31-C8 | Con tres años de datos abre en menos de un segundo, y las gráficas se pueden leer como tabla | Navegador: datos generados y accesibilidad |

### Pruebas manuales de la fase 7 · [#64](https://github.com/DavidVerduin/gym-tracker/issues/64)

| Id | Prueba | Se da por buena si |
|---|---|---|
| M7.1 | El cardio del gimnasio | Tardas menos de medio minuto, no dudas de dónde va cada dato y el total coincide, salvo el redondeo de la máquina. |
| M7.2 | Un entrenamiento sin el móvil | Lo apuntas en un par de minutos, y al entrenar otra vez sale como última vez. |
| M7.3 | Cardio fuera del gimnasio | Queda en su día y no has tenido que abrir una sesión. |
| M7.4 | Ver si mejoras | Los minutos cuadran y la gráfica te dice algo que no sabías o te lo confirma. |
