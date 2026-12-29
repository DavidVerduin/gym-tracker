# La imagen de Node no va fijada a propósito: al reconstruirla cada semana recibe los parches de seguridad.
# Interfaz Angular
FROM node:22-bookworm-slim AS web
WORKDIR /repo/frontend
COPY frontend/package.json frontend/package-lock.json frontend/.npmrc ./
RUN npm ci --no-audit --no-fund
COPY shared/ /repo/shared/
COPY frontend/ ./
RUN npm run build

FROM node:22-bookworm-slim AS deps
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json backend/.npmrc ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production PORT=4600 DATA_DIR=/data STATIC_DIR=/app/web
WORKDIR /app/backend
COPY --from=deps /app/backend/node_modules ./node_modules
COPY backend/package.json ./
COPY backend/migrations ./migrations
COPY backend/src ./src
COPY shared/package.json /app/shared/
COPY shared/src /app/shared/src
COPY --from=web /repo/frontend/dist/frontend/browser /app/web
RUN mkdir -p /data /copias && chown node:node /data /copias
# Número de la última APK publicada, para avisar en el móvil de que hay una nueva
ARG APK_CODE=0
ENV APK_CODE=$APK_CODE
USER node
VOLUME ["/data"]
EXPOSE 4600
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Modo restringido: no puede ejecutar programas ni leer o escribir fuera de lo suyo.
CMD ["node", "--disable-warning=ExperimentalWarning", "--permission", "--allow-fs-read=/app", "--allow-fs-read=/data", "--allow-fs-write=/data", "--disable-proto=delete", "--disallow-code-generation-from-strings", "src/server.js"]
