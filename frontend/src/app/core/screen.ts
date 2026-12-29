import { registerPlugin } from '@capacitor/core';

/** La pantalla del móvil, solo en la APK: que no se apague y el color que hay detrás de las barras del sistema. */
export const Screen = registerPlugin<{ awake(o: { on: boolean }): Promise<void>; paint(o: { top: string; bottom: string }): Promise<void> }>('Screen');
