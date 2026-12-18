import type { CachePort } from '../../domain/index.js';

/**
 * Cache-aside: devuelve el valor de la caché o, si no está, lo carga de la
 * fuente (SQL Server), lo guarda y lo devuelve.
 */
export async function obtenerOCargar<T>(
  cache: CachePort,
  clave: string,
  ttlSegundos: number,
  cargar: () => Promise<T>,
): Promise<T> {
  const enCache = await cache.obtener<T>(clave);
  if (enCache !== null) return enCache;

  const valor = await cargar();
  if (valor !== null && valor !== undefined) await cache.guardar(clave, valor, ttlSegundos);
  return valor;
}
