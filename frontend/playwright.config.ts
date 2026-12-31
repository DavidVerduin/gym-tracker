import { readdirSync, statSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

/** Servidor real con base temporal y el build de Angular. Cada prueba corre en móvil y PC con Chromium, y en móvil con WebKit. */
const PORT = 4720;
const size = (width: number, height: number, touch: boolean) => ({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
// Las pruebas usan lo ya compilado: si el código es más nuevo, se estaría probando otra cosa.
const newest = (dir: string): number => Math.max(0, ...readdirSync(dir, { withFileTypes: true }).map((e) => (e.isDirectory() ? newest(`${dir}/${e.name}`) : statSync(`${dir}/${e.name}`).mtimeMs)));
if (newest('src') > newest('dist')) throw new Error('El paquete compilado es anterior al código: ejecuta antes «npm run build».');

export default defineConfig({
  testDir: './e2e', outputDir: process.env['PW_OUT'] ?? 'test-results/run', timeout: Number(process.env['PW_TIMEOUT'] ?? 45_000), workers: process.env['PW_WORKERS'] ? Number(process.env['PW_WORKERS']) : 2, fullyParallel: true, retries: 0, reporter: [['list']],
  snapshotPathTemplate: '{testDir}/capturas/{arg}-{projectName}{ext}',
  expect: { timeout: 10_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  // Los tutoriales ya vistos: taparían lo que mira cada prueba. Los suyos, en tours.spec.ts, empiezan sin nada.
  use: { storageState: { cookies: [], origins: [{ origin: `http://localhost:${PORT}`, localStorage: [{ name: 'gym.tutoriales', value: '*' }] }] }, serviceWorkers: 'block' /* con él, las pruebas no verían las peticiones que simulan; lo prueba release.spec.ts */, contextOptions: { reducedMotion: 'reduce' }, /* sin transiciones: a medio cambio de color, el contraste no es el de verdad */ baseURL: `http://localhost:${PORT}`, trace: 'off', locale: 'es-ES', timezoneId: 'Europe/Madrid' },
  projects: [
    { name: 'movil', use: { browserName: 'chromium', ...size(390, 844, true) } },
    { name: 'pc', use: { browserName: 'chromium', ...size(1280, 800, false) } },
    { name: 'webkit', use: { browserName: 'webkit', ...size(390, 844, true) } },
  ],
  webServer: {
    command: 'rm -rf /tmp/gym-e2e && node --disable-warning=ExperimentalWarning ../backend/src/server.js',
    url: `http://localhost:${PORT}/api/health`, reuseExistingServer: false,
    env: { PORT: String(PORT), DATA_DIR: '/tmp/gym-e2e', LOGIN_MAX_ATTEMPTS: '1000', STATIC_DIR: 'dist/frontend/browser' },
  },
});
