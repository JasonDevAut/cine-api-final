/**
 * Caché clave-valor. Las implementaciones NO deben lanzar errores si el
 * almacenamiento no está disponible: en ese caso `obtener` devuelve null y
 * las escrituras se ignoran (la aplicación sigue funcionando con SQL Server).
 */
export const CACHE_PORT = Symbol('CACHE_PORT');
export interface CachePort {
  obtener<T>(clave: string): Promise<T | null>;
  guardar<T>(clave: string, valor: T, ttlSegundos: number): Promise<void>;
  guardarVarios(
    entradas: { clave: string; valor: unknown }[],
    ttlSegundos: number,
  ): Promise<boolean>;
  eliminar(...claves: string[]): Promise<void>;
  eliminarPorPrefijo(prefijo: string): Promise<void>;
  /** Espera a que el almacenamiento esté listo (o hasta el timeout). */
  disponible(timeoutMs?: number): Promise<boolean>;
}
