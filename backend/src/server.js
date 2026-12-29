import http from 'node:http';
import { createApp } from './app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
const server = http.createServer(createApp({ config }));
server.listen(config.port, () => console.log(`[server] escuchando en el puerto ${config.port}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => {
  server.close(() => process.exit(0));
  server.closeIdleConnections();
  setTimeout(() => server.closeAllConnections(), 1500).unref();
});
