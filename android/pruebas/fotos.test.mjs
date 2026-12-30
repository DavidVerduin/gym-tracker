import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { APP, helper, open, photo, reset, screen, sh, sleep, until } from './movil.mjs';

before(helper); after(() => sh('am force-stop com.android.camera2'));

test('la foto de un ejercicio propio se hace con la cámara del móvil', async () => {
  reset(); sh('pm grant com.android.camera2 android.permission.CAMERA'); let app = await open(); await app.tap('Preparar'); await app.tap('Busca entre'); await app.see('776 ejercicios'); await app.tap('Nuevo ejercicio'); await app.see('Hacer foto');
  await app.tap('Hacer foto'); app.close();
  await until('se abre la cámara', () => sh('dumpsys activity activities | grep -m1 topResumedActivity').includes('camera2')); await sleep(3000);
  // Los primeros avisos de la cámara cambian según el móvil: se insiste con el disparador y el visto bueno.
  await until('la foto vuelve a la aplicación', async () => {
    if (sh('dumpsys activity activities | grep -m1 topResumedActivity').includes(APP)) return true;
    const ok = screen().find((n) => /^(next|siguiente|done|listo|shutter|obturador|hecho)$/i.test(n.text)); if (ok) sh(`input tap ${ok.x} ${ok.y}`); else sh('input keyevent KEYCODE_CAMERA'); return false;
  }, 60_000, 2000);
  app = await open(); await until('se ve la foto', () => app.eval('document.querySelector("exercise-form img")?.naturalWidth > 100')); photo('30-foto-hecha'); assert.equal(await app.eval('Math.max(document.querySelector("exercise-form img").naturalWidth, document.querySelector("exercise-form img").naturalHeight) <= 1000'), true); app.close();
  assert.ok(!sh(`dumpsys package ${APP}`).includes('android.permission.CAMERA'), 'no pide permiso para la cámara');
});
