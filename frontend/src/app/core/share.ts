import { Capacitor, registerPlugin } from '@capacitor/core';

const Native = registerPlugin<{ share(o: { text: string }): Promise<void> }>('Link');
/** El navegador solo deja compartir con https; Android, siempre. */
export const canShare = () => Capacitor.isPluginAvailable('Link') || !!navigator.share;
export async function share(text: string) {
  if (Capacitor.isPluginAvailable('Link')) return Native.share({ text });
  try { await navigator.share({ text }); } catch (e: any) { if (e.name !== 'AbortError') throw e; } // ha cerrado el menú sin elegir
}
/** Copia lo que pone en ese elemento. Sin https no hay portapapeles moderno: se selecciona y se copia como con el teclado. Falso si no se ha podido, y queda seleccionado para copiarlo a mano. */
export async function copy(from: HTMLElement) {
  try { await navigator.clipboard.writeText(from.textContent!.trim()); return true; } catch { /* sin permiso o sin https */ }
  const s = getSelection()!, r = document.createRange(); r.selectNodeContents(from); s.removeAllRanges(); s.addRange(r); if (!document.execCommand('copy')) return false; s.removeAllRanges(); return true;
}
