import { Inject, Injectable, Logger } from '@nestjs/common';
import type { CachePort } from '../../domain/index.js';
import { REDIS_CLIENT, type RedisCine } from './redis.provider.js';

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/**
 * Implementación de CachePort con Redis. Nunca lanza errores: si Redis no está
 * disponible registra una advertencia y la aplicación sigue con SQL Server.
 */
@Injectable()
export class RedisCacheAdapter implements CachePort {
  private readonly logger = new Logger('RedisCache');

  constructor(@Inject(REDIS_CLIENT) private readonly redis: RedisCine) {}

  async obtener<T>(clave: string): Promise<T | null> {
    if (!this.listo()) return null;
    try {
      const valor = await this.redis.get(clave);
      return valor === null ? null : (JSON.parse(valor, revivirFechas) as T);
    } catch (error) {
      this.advertir('leer', clave, error);
      return null;
    }
  }

  async guardar<T>(clave: string, valor: T, ttlSegundos: number): Promise<void> {
    if (!this.listo()) return;
    try {
      await this.redis.set(clave, JSON.stringify(valor), 'EX', ttlSegundos);
    } catch (error) {
      this.advertir('guardar', clave, error);
    }
  }

  async guardarVarios(
    entradas: { clave: string; valor: unknown }[],
    ttlSegundos: number,
  ): Promise<boolean> {
    if (!this.listo() || entradas.length === 0) return false;
    try {
      const pipeline = this.redis.pipeline();
      for (const { clave, valor } of entradas)
        pipeline.set(clave, JSON.stringify(valor), 'EX', ttlSegundos);
      const resultados = (await pipeline.exec()) ?? [];
      return resultados.every(([error]) => error === null);
    } catch (error) {
      this.advertir('guardar en lote', `${entradas.length} claves`, error);
      return false;
    }
  }

  async eliminar(...claves: string[]): Promise<void> {
    if (!this.listo() || claves.length === 0) return;
    try {
      await this.redis.unlink(...claves);
    } catch (error) {
      this.advertir('eliminar', claves.join(', '), error);
    }
  }

  async eliminarPorPrefijo(prefijo: string): Promise<void> {
    if (!this.listo()) return;
    try {
      let cursor = '0';
      do {
        const [siguiente, claves] = await this.redis.scan(
          cursor,
          'MATCH',
          `${prefijo}*`,
          'COUNT',
          200,
        );
        if (claves.length > 0) await this.redis.unlink(...claves);
        cursor = siguiente;
      } while (cursor !== '0');
    } catch (error) {
      this.advertir('eliminar por prefijo', prefijo, error);
    }
  }

  disponible(timeoutMs = 3000): Promise<boolean> {
    if (this.listo()) return Promise.resolve(true);
    return new Promise((resolve) => {
      const alListo = () => {
        clearTimeout(timer);
        resolve(true);
      };
      const timer = setTimeout(() => {
        this.redis.off('ready', alListo);
        resolve(false);
      }, timeoutMs);
      this.redis.once('ready', alListo);
    });
  }

  private listo(): boolean {
    return this.redis.status === 'ready';
  }

  private advertir(operacion: string, clave: string, error: unknown): void {
    this.logger.warn(`No se pudo ${operacion} en caché (${clave}): ${(error as Error).message}`);
  }
}

function revivirFechas(_clave: string, valor: unknown): unknown {
  return typeof valor === 'string' && FECHA_ISO.test(valor) ? new Date(valor) : valor;
}
