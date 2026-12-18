-- Bloqueo "todo o nada" de butacas de una función.
-- KEYS[1..n]  = lock:funcion:{f}:butaca:{b}   (una por butaca)
-- KEYS[n+1]   = locks:funcion:{f}:cliente:{c} (SET con las butacas del cliente)
-- ARGV[1]     = clienteId
-- ARGV[2]     = ttl en segundos
-- ARGV[3..]   = ids de butaca (mismo orden que KEYS)
-- Devuelve {1} si bloqueó todas, o {0, id1, id2...} con las tomadas por otro cliente.
-- Redis ejecuta el script completo sin interrupciones: no hay bloqueos a medias.

local cliente = ARGV[1]
local ttl = tonumber(ARGV[2])
local n = #KEYS - 1
local ocupadas = {}

for i = 1, n do
  local dueno = redis.call('GET', KEYS[i])
  if dueno and dueno ~= cliente then
    table.insert(ocupadas, ARGV[i + 2])
  end
end

if #ocupadas > 0 then
  table.insert(ocupadas, 1, 0)
  return ocupadas
end

for i = 1, n do
  -- Si ya era del mismo cliente, se renueva el TTL
  redis.call('SET', KEYS[i], cliente, 'EX', ttl)
  redis.call('SADD', KEYS[n + 1], ARGV[i + 2])
end
redis.call('EXPIRE', KEYS[n + 1], ttl)

return {1}
