// Genera la imagen de fondo de cada tema en `public/fondo/`. Solo hace falta si cambian sus tonos (`art` en `shared/src/themes.js`) o hay un tema nuevo.
//   scripts/fondo.sh
// Sale de una imagen de Android (procedencia y licencia, en `public/fondo/LICENCIA.txt`): se queda con la luz de cada punto y le da los tonos del tema.
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { THEMES } from '../../shared/src/themes.js';

const [, , source] = process.argv, out = new URL('../public/fondo/', import.meta.url), browser = await chromium.launch(), page = await browser.newPage();
const png = fs.readFileSync(source).toString('base64'); let total = 0;
for (const t of THEMES) {
  const webp = await page.evaluate(async ([png, ...tones]) => {
    const i = new Image(); i.src = `data:image/png;base64,${png}`; await i.decode();
    const c = document.createElement('canvas'); c.width = 1296; c.height = 1440; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
    // La luz que tienen en la original el negro, el círculo, la mancha y la zona clara.
    const at = [0.07, 0.21, 0.6, 0.88], rgb = tones.map((h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))), d = g.getImageData(0, 0, c.width, c.height);
    for (let k = 0; k < d.data.length; k += 4) {
      const v = (d.data[k] * 0.2126 + d.data[k + 1] * 0.7152 + d.data[k + 2] * 0.0722) / 255, n = v >= at[2] ? 2 : v >= at[1] ? 1 : 0, f = Math.min(1, Math.max(0, (v - at[n]) / (at[n + 1] - at[n])));
      for (let j = 0; j < 3; j++) d.data[k + j] = rgb[n][j] + (rgb[n + 1][j] - rgb[n][j]) * f;
    }
    g.putImageData(d, 0, 0); return c.toDataURL('image/webp', 0.94).split(',')[1];
  }, [png, t.vars.bg, ...t.art]);
  const b = Buffer.from(webp, 'base64'); total += b.length; fs.writeFileSync(new URL(`${t.id}.webp`, out), b); console.log(t.id, b.length);
}
console.log('total', total); await browser.close();
