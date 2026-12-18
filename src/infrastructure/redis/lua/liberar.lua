-- Libera butacas bloqueadas SOLO si pertenecen al cliente que lo pide.
-- KEYS[1]   = locks:funcion:{f}:cliente:{c} (SET con las butacas del cliente)
-- ARGV[1]   = clienteId
-- ARGV[2]   = prefijo de la clave de bloqueo: lock:funcion:{f}:butaca:
-- ARGV[3..] = ids de butaca a liberar (si no se envían, se liberan todas las del cliente)
-- Devuelve la lista de ids liberados.

local cliente = ARGV[1]
local prefijo = ARGV[2]
local ids = {}

if #ARGV > 2 then
  for i = 3, #ARGV do
    table.insert(ids, ARGV[i])
  end
else
  ids = redis.call('SMEMBERS', KEYS[1])
end

local liberadas = {}
for _, id in ipairs(ids) do
  local clave = prefijo .. id
  if redis.call('GET', clave) == cliente then
    redis.call('DEL', clave)
    table.insert(liberadas, id)
  end
  redis.call('SREM', KEYS[1], id)
end

return liberadas
