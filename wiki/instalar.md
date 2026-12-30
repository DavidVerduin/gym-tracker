# Gym Tracker — Instalar y actualizar

## En el móvil Android
1. Abre en el móvil la [última versión](https://github.com/DavidVerduin/gym-tracker/releases/latest/download/gym-tracker.apk) y ábrela al terminar la descarga.
2. La primera vez, Android pide permiso para instalar aplicaciones desde el navegador. Dáselo.
3. Al poner en marcha el cronómetro, acepta las notificaciones: ahí sigue el tiempo al salir de la aplicación.
4. Para manejar la música, empieza una sesión, toca «Cómo se activa» en la barra negra de abajo y sigue los pasos.
5. Para no perder nada si cambias de móvil, entra en tu cuenta: Ajustes → Cuenta. La dirección es la de tu servidor.

Sin cuenta funciona igual, pero lo apuntado se queda solo en ese móvil.

## Actualizar
La aplicación avisa cuando hay una versión nueva, nunca con una sesión en marcha. Se descarga, se abre y se instala encima: conserva los datos, la cuenta y los permisos. Una versión antigua sigue funcionando. Si algún día deja de entenderse con el servidor, lo dice y guarda lo pendiente hasta que actualices.

## En el ordenador
Abre la dirección de tu servidor. Con https, el navegador ofrece instalarla y después se abre también sin conexión. Sin https funciona, pero necesita red.

## La verificación de desarrolladores de Google
En 2027 Google extiende al resto del mundo un control sobre las aplicaciones instaladas fuera de su tienda: tendrán que venir de un desarrollador registrado. Aún no hay fecha para España. Hay tres salidas, todas gratuitas:

- **Cuenta de distribución limitada**, para uso personal: hasta 50 dispositivos y sin documento de identidad. Pide una cuenta de Google con verificación en dos pasos y un perfil de pagos. En ella se registran el nombre de la aplicación (`io.github.davidverduin.gymtracker`) y su clave de firma, y cada móvil se autoriza con un código QR o un enlace. [Guía de Google](https://developer.android.com/developer-verification/guides/limited-distribution).
- **Modo avanzado de Android**, sin cuenta: se activa una vez en el móvil y hace esperar un día. Si se desactiva, las actualizaciones fallan.
- **Por cable, con ADB:** no pide verificación.

[Preguntas frecuentes de Google](https://developer.android.com/developer-verification/guides/faq), consultadas el 29 de diciembre de 2026.
