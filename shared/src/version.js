/** Versión del protocolo entre dispositivo y servidor. Solo sube cuando uno de los dos dejaría de entender al otro. Si el dispositivo es más nuevo que el servidor, espera sin enviar nada. */
export const PROTOCOL = 2;
/** El más antiguo que el servidor aún entiende. El 1 no conocía el cardio: enseñaría mal lo apuntado y podría estropearlo. A los anteriores les pide actualizar, sin perder lo que tengan pendiente. */
export const OLDEST = 2;
/** Dónde se descarga siempre la última APK. Va escrito aquí: el servidor solo dice qué número tiene, no de dónde bajarla. */
export const APK_URL = 'https://github.com/DavidVerduin/gym-tracker/releases/latest/download/gym-tracker.apk';
/** El nombre de una versión a partir de su número, igual que en el CI. @param {number} code */
export const versionName = (code) => `1.0.${code}`;
