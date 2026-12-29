/** Versión del protocolo entre dispositivo y servidor. Solo sube cuando un dispositivo antiguo dejaría de entenderse con el servidor. */
export const PROTOCOL = 1;
/** El más antiguo que el servidor aún entiende. A los anteriores les pide actualizar, sin perder lo que tengan pendiente. */
export const OLDEST = 1;
