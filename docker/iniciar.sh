#!/bin/sh
# =============================================================================
# Arranque del contenedor de api-cine.
#
# REDIS_EMBEBIDO=true → inicia Redis dentro del mismo contenedor (127.0.0.1:6379)
# antes de la API. Se usa en Azure Container Apps con entornos "express"
# (suscripción Azure for Students), que no permiten contenedores sidecar ni
# exponer Redis por TCP como otra app. Con Redis embebido la app debe tener
# como máximo 1 réplica, para que todos los clientes compartan el mismo Redis.
#
# Sin REDIS_EMBEBIDO (desarrollo local, docker-compose) solo se inicia la API y
# Redis corre en su propio contenedor.
# =============================================================================
set -e

if [ "${REDIS_EMBEBIDO:-false}" = "true" ]; then
  echo "[iniciar] Redis embebido en 127.0.0.1:6379"
  # Si Redis termina por cualquier motivo, se vuelve a iniciar
  (
    while true; do
      redis-server --bind 127.0.0.1 --port 6379 --save "" --appendonly no --protected-mode yes
      echo "[iniciar] Redis terminó; reiniciando en 1 s" >&2
      sleep 1
    done
  ) &

  # Espera hasta 5 s a que Redis responda (la API igual reintenta la conexión)
  i=0
  until redis-cli -h 127.0.0.1 -p 6379 ping > /dev/null 2>&1 || [ $i -ge 25 ]; do
    i=$((i + 1))
    sleep 0.2
  done
fi

# La API reemplaza a este script como proceso principal: recibe las señales
# de parada de Azure/Docker y cierra ordenadamente SQL Server, Redis y los logs.
exec node dist/main.js
