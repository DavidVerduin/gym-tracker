# Pruebas manuales

Lo que solo puede comprobar una persona con su móvil. Cada fase tiene su issue: ahí se marcan y se anota el resultado. Para decir cómo ha ido basta con el número, por ejemplo «M1.2 mal: se paró al bloquear».

## Fase 1 · Viabilidad en el móvil · [#19](https://github.com/DavidVerduin/gym-tracker/issues/19)

### M1.1 · Instalar la APK

Cada fabricante cambia los avisos de instalación.

1. Descarga la APK desde el enlace de la issue.
2. Instálala y ábrela.
3. Apunta la marca del móvil y la versión de Android.

- **Bien si:** Se abre y enseña el cronómetro.
- **Si falla:** Se instala por cable y se revisa la T12 antes de seguir.

### M1.2 · Diez minutos en otra app

El ahorro de batería de cada fabricante no existe en el emulador.

1. Inicia el cronómetro a la vez que otro reloj.
2. Usa WhatsApp cinco minutos.
3. Bloquea el móvil otros cinco.

- **Bien si:** La diferencia con el otro reloj es de un segundo como mucho y la notificación no ha desaparecido.
- **Si falla:** Se pasa a un servicio en primer plano, que Android respeta más.

### M1.3 · Pausar y reiniciar con el móvil bloqueado

Depende de la pantalla de bloqueo de tu móvil.

1. Bloquea el móvil con el cronómetro en marcha.
2. Pausa, sigue y reinicia desde la notificación.
3. Desbloquea y abre la app.

- **Bien si:** La app marca lo mismo que la notificación.
- **Si falla:** Los botones se quedan solo para el móvil desbloqueado.

### M1.4 · Dar el permiso de la música

Android lo restringe en las apps instaladas fuera de la tienda, y los menús cambian según la marca.

1. Empieza una sesión y sigue la guía de la barra negra de abajo.
2. Si aparece «ajuste restringido», permítelo en la información de la app y vuelve a intentarlo.

- **Bien si:** La app enseña lo que está sonando.
- **Si falla:** Se queda el botón «Abrir Spotify» y el control pasa a la notificación de Spotify.

### M1.5 · Controlar Spotify

No se puede instalar Spotify en el CI.

1. Pon una lista en Spotify y vuelve a la app, con una sesión en marcha.
2. Pausa, sigue y cambia de canción varias veces.
3. Repítelo tras cinco minutos con el móvil bloqueado.

- **Bien si:** Cada botón responde en un segundo y el título siempre es el correcto.
- **Si falla:** Se corrige en la T03 antes de cerrar la fase.

## Fase 2 · Datos que no se pierden · [#20](https://github.com/DavidVerduin/gym-tracker/issues/20)

### M2.1 · Activar HTTPS en Tailscale

Solo puede hacerlo el dueño de la cuenta.

1. En la consola de Tailscale, apartado DNS, activa «HTTPS Certificates».
2. En el servidor, sigue el punto «HTTPS» del `README.md`.

- **Bien si:** La dirección de la app abre con candado. Sirve también para Ogaspendio.
- **Si falla:** La app sigue funcionando sin sincronizar hasta que esté activo.

### M2.2 · Sincronizar con cobertura real

La red móvil y Tailscale reales no se pueden simular del todo.

1. Con el modo avión puesto, crea un ejercicio propio con foto en el móvil.
2. Quita el modo avión, con Tailscale activo.
3. Abre la web en el ordenador.

- **Bien si:** El contador llega a cero y el ejercicio sale en el ordenador una sola vez.
- **Si falla:** Se corrige en la T05 antes de cerrar la fase.

### M2.3 · Revisar los nombres en español

Que un nombre suene natural no lo decide un test.

1. Busca los ejercicios que haces habitualmente.
2. Apunta los que tengan un nombre raro o equivocado.

- **Bien si:** Encuentras todos los tuyos a la primera.
- **Si falla:** Se corrigen en el catálogo; los que falten se añaden.

### M2.4 · Ver las fotos

Hay que confirmar que las imágenes representan bien el ejercicio.

1. Abre diez ejercicios tuyos con las fotos ya descargadas.

- **Bien si:** Reconoces cada uno sin leer el nombre.
- **Si falla:** Cambias esa foto por una tuya.

## Fase 3 · La sesión en el gimnasio · [#21](https://github.com/DavidVerduin/gym-tracker/issues/21)

### M3.1 · Un entrenamiento real entero

Es el objetivo de la app: ninguna simulación lo sustituye.

1. Haz una sesión completa usando solo la app.
2. Apunta cada vez que hayas tenido que salir de ella, dudado o repetido un toque.

- **Bien si:** No has tenido que abrir otra app para entrenar y todo lo hecho está apuntado.
- **Si falla:** Cada tropiezo pasa a ser una issue antes de cerrar la fase.

### M3.2 · Leer el cronómetro de lejos

Depende de tu vista, del móvil y de la luz del gimnasio.

1. Deja el móvil apoyado y aléjate tres metros.

- **Bien si:** Lees el tiempo.
- **Si falla:** Se agranda o se cambia el contraste.

### M3.3 · Sesión sin cobertura

Confirma en un móvil real lo que ya prueba el emulador.

1. Activa el modo avión antes de empezar.
2. Haz la sesión, termínala y vuelve a casa.

- **Bien si:** Se ven las imágenes, y al reconectar todo aparece en la web.
- **Si falla:** Se corrige en la T11 antes de cerrar la fase.

### M3.4 · Batería

El consumo solo se mide en un móvil real.

1. Apunta la batería al empezar y al terminar una sesión de una hora con la pantalla encendida.

- **Bien si:** Gasta un 15 % como mucho.
- **Si falla:** Se baja el brillo de la app tras un rato sin tocarla.

### M3.5 · Lector de pantalla

Los tests automáticos solo detectan parte de los problemas.

1. Activa TalkBack.
2. Apunta una serie con «+1» y cambia un peso en la ficha.

- **Bien si:** Se entiende qué se ha apuntado sin mirar.
- **Si falla:** Se corrigen los textos que lee.

### M3.6 · Actualizar encima

Confirma en tu móvil lo que ya prueba el emulador.

1. Con datos sin subir, instala la versión nueva desde el aviso de la app.

- **Bien si:** Conserva los datos, la cuenta y los permisos.
- **Si falla:** Se corrige en la T12 antes de usarla a diario.

### M3.7 · Cuenta de distribución limitada

Requiere tu cuenta de Google, con verificación en dos pasos y un perfil de pagos.

1. Crea la cuenta gratuita de distribución limitada: la página «instalar» de la wiki dice qué pide y enlaza la guía de Google.
2. Autoriza tu móvil.

- **Bien si:** La APK se instala sin avisos de desarrollador sin verificar.
- **Si falla:** Quedan dos vías: el modo avanzado de Android, con un día de espera la primera vez, o instalar por cable.

## Fase 4 · Preparar la semana · [#22](https://github.com/DavidVerduin/gym-tracker/issues/22)

### M4.1 · Preparar tu semana

Solo tú sabes si el resultado se parece a tu rutina.

1. Crea en el ordenador tu grupo de sesiones real.
2. Ábrelo en el móvil y empieza la primera.

- **Bien si:** Está todo y no has tenido que repetir ningún dato en el móvil.
- **Si falla:** Cada tropiezo pasa a ser una issue.

### M4.2 · El aviso acierta

Lo que para ti «falta» es un criterio personal.

1. Úsalo una semana entera.
2. Cada vez que salga el aviso, apunta si tenía razón.

- **Bien si:** No avisa de nada que ya tuvieras previsto ni se calla algo que faltaba.
- **Si falla:** Se ajustan los grupos vigilados o la cuenta de los secundarios.

### M4.3 · Entender el dibujo

Que se reconozca de un vistazo no lo mide un test.

1. Mira el mapa cinco segundos y di qué grupos faltan.
2. Compáralo con el texto.

- **Bien si:** Coincides con el texto.
- **Si falla:** Se simplifican las zonas o los colores.

## Fase 5 · Progreso y calidad · [#23](https://github.com/DavidVerduin/gym-tracker/issues/23)

### M5.1 · Los números cuadran

Contrasta el cálculo con tus propios datos.

1. Tras dos semanas de uso, elige tres ejercicios.
2. Calcula a mano el peso máximo y el volumen de su última sesión.

- **Bien si:** Coinciden.
- **Si falla:** El caso se añade como test y se corrige.

### M5.2 · El análisis sirve de algo

La utilidad la decides tú.

1. Lee el análisis de dos semanas.
2. Marca cada observación como útil, obvia o equivocada.

- **Bien si:** Ninguna equivocada y al menos la mitad útiles.
- **Si falla:** Se quitan o se ajustan las que no aporten.

### M5.3 · Una meta de verdad

Comprueba el recorrido completo en el tiempo.

1. Ponte una meta alcanzable en dos semanas y cúmplela.

- **Bien si:** El avance ha sido correcto y el aviso ha salido al terminar la sesión.
- **Si falla:** Se corrige en la T17.

## Fase 6 · Cuentas de la casa · [#56](https://github.com/DavidVerduin/gym-tracker/issues/56)

### M6.1 · Invitar a alguien de casa

La cámara, la red y otra persona solo se prueban de verdad.

1. En Ajustes → Cuentas de la casa, crea una invitación.
2. La otra persona escanea el QR con la cámara de su móvil y sigue los pasos.

- **Bien si:** Crea su cuenta sin que le expliques nada y ve la app vacía, sin tus datos.
- **Si falla:** Apunta en qué paso se ha parado: se corrige en la T25 o la T26.

### M6.2 · Olvidar la contraseña

Comprueba el recorrido entre dos personas.

1. Desde tu cuenta, crea un enlace de contraseña nueva para la otra persona y envíaselo.
2. La otra persona lo abre y pone una contraseña.

- **Bien si:** Entra con la nueva, la antigua ya no vale y no ha perdido nada.
- **Si falla:** Se corrige en la T24 o la T25.

## Fase 7 · Cardio y sesiones de otro día · [#64](https://github.com/DavidVerduin/gym-tracker/issues/64)

### M7.1 · El cardio del gimnasio

Si es cómodo con las manos ocupadas y si los números cuadran con los de la máquina solo se ve allí.

1. Haz un cardio de seguido y apúntalo al bajar de la máquina.
2. Otro día, haz uno por intervalos y apúntalo con «+1» o todo al final.
3. Compara el total con el de la pantalla de la máquina.

- **Bien si:** Tardas menos de medio minuto, no dudas de dónde va cada dato y el total coincide, salvo el redondeo de la máquina.
- **Si falla:** Apunta qué dato no encontrabas o qué sobraba: se corrige en la T29.

### M7.2 · Un entrenamiento sin el móvil

Comprueba que sirve cuando se apunta de memoria.

1. Entrena un día sin apuntar nada.
2. En casa, usa «Apuntar otro día».

- **Bien si:** Lo apuntas en un par de minutos, y al entrenar otra vez sale como última vez.
- **Si falla:** Se corrige en la T27.

### M7.3 · Cardio fuera del gimnasio

El caso real de «Apuntar cardio».

1. Sal a andar, a correr o en bici.
2. Apúntalo al día siguiente desde el inicio.

- **Bien si:** Queda en su día y no has tenido que abrir una sesión.
- **Si falla:** Se corrige en la T30.

### M7.4 · Ver si mejoras

Que las gráficas digan algo útil solo se sabe con datos propios.

1. Tras dos o tres semanas de cardio, abre su progreso y la semana.
2. Repasa los minutos de una semana a mano.

- **Bien si:** Los minutos cuadran y la gráfica te dice algo que no sabías o te lo confirma.
- **Si falla:** Di qué esperabas ver: se corrige en la T31.

## Fase 8 · Correr fuera con mapa · [#79](https://github.com/DavidVerduin/gym-tracker/issues/79)

El repositorio es público: no pongas en la issue capturas del mapa ni de tus rutas.

### M8.1 · Media hora con el móvil en el bolsillo

El ahorro de batería de cada marca solo se ve en su móvil. Es la prueba que más importa.

1. Sigue la guía de la app para dejarla «Sin restricciones» de batería.
2. Pulsa «Salir a correr», empieza, apaga la pantalla y corre o anda media hora con música.
3. Al terminar, mira si a la ruta le falta algún trozo.

- **Bien si:** La ruta está entera, el tiempo coincide y la música no se ha cortado.
- **Si falla:** Di a qué minuto se corta y el modelo del móvil: se corrige en la T33.

### M8.2 · Comparar los datos

Solo se sabe si los números son buenos contra algo que ya conoces.

1. Haz un recorrido que tengas medido, una pista de atletismo o lleva a la vez Adidas Running.
2. Compara distancia, ritmo medio, parciales y desnivel.

- **Bien si:** La distancia se separa menos de un 3 % y el desnivel te parece razonable.
- **Si falla:** Manda los dos resultados: se corrige en la T32.

### M8.3 · Mirar el mapa corriendo

Leer una pantalla al sol y en movimiento no se puede simular.

1. Mira el mapa de día y de noche, en calle, aérea y 3D.
2. Pausa y sigue sin pararte.

- **Bien si:** Encuentras el dato que buscas de un vistazo y aciertas con los botones.
- **Si falla:** Di qué no se leía: se corrige en la T34 o la T35.

### M8.4 · Sin cobertura

El caso de una salida al monte.

1. Guarda la zona antes de salir.
2. Corre con los datos móviles quitados.
3. Vuelve a ponerlos en casa.

- **Bien si:** El mapa de la zona se ve, la ruta sale entera y luego aparece en la web.
- **Si falla:** Se corrige en la T34 o la T37.

### M8.5 · Batería

Depende del móvil y de sus años.

1. Apunta la batería antes y después de una hora corriendo con la pantalla apagada.

- **Bien si:** Gasta menos de un 10 % en una hora.
- **Si falla:** Di cuánto ha gastado y cuánto tiempo estuvo la pantalla encendida: se corrige en la T33.

### M8.6 · Los tutoriales con alguien nuevo

Quien ya conoce la app no puede juzgar si se entienden.

1. Dale la app a alguien de casa que no la haya usado.
2. Míralo sin ayudar hasta que apunte un ejercicio.

- **Bien si:** Lo consigue sin preguntarte, o se salta el tutorial y tampoco lo necesita.
- **Si falla:** Di en qué pantalla se atascó: se corrige en la T39.
