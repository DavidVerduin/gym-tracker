import { registerPlugin } from '@capacitor/core';

/** La pantalla del móvil, solo en la APK: que no se apague. */
export const Screen = registerPlugin<{ awake(o: { on: boolean }): Promise<void> }>('Screen');
