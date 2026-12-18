# ---------------------------------------------------------------- build
FROM node:24-alpine AS build
WORKDIR /app

# Sin package-lock.json (regla de entrega): npm install, no npm ci
COPY package.json .npmrc ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# -------------------------------------------------------------- runtime
FROM node:24-alpine
# tzdata: zona horaria de Lima · redis: Redis embebido opcional (REDIS_EMBEBIDO=true)
RUN apk add --no-cache tzdata redis

# TZ: la fecha del archivo de log (log-YYYY-MM-DD.log) y las fechas de SQL Server son de Perú
ENV NODE_ENV=production \
    TZ=America/Lima \
    PORT=3000 \
    LOG_DIR=/app/logs

WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY docker/iniciar.sh ./iniciar.sh
RUN chmod +x ./iniciar.sh && mkdir -p /app/logs && chown node:node /app/logs

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" > /dev/null || exit 1

# El servidor escucha en la variable de entorno PORT.
# iniciar.sh arranca Redis dentro del contenedor si REDIS_EMBEBIDO=true y luego la API.
CMD ["./iniciar.sh"]
