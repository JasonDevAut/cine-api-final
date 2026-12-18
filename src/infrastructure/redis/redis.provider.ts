import { Logger, type FactoryProvider } from '@nestjs/common';
import { Redis } from 'ioredis';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

export const REDIS_CLIENT = Symbol('REDIS_CLIENT');

/** Cliente de Redis de la aplicación. */
export type RedisCine = Redis;

/**
 * Factory Pattern (useFactory): crea el cliente de Redis según REDIS_URL.
 * - enableOfflineQueue = false y maxRetriesPerRequest = 1: si Redis está caído
 *   los comandos fallan enseguida (la API responde 503 o usa SQL Server) en vez
 *   de quedarse esperando.
 * - Reintenta la conexión en segundo plano indefinidamente.
 */
export const redisClientProvider: FactoryProvider<RedisCine> = {
  provide: REDIS_CLIENT,
  inject: [APP_CONFIG],
  useFactory: (config: AppConfig) => {
    const logger = new Logger('Redis');
    const cliente = new Redis(config.redis.url, {
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      retryStrategy: (intentos) => Math.min(intentos * 500, 5000),
    });

    let caido = false;
    cliente.on('ready', () => {
      logger.log(
        caido ? 'Conexión con Redis restablecida' : `Conectado a ${new URL(config.redis.url).host}`,
      );
      caido = false;
    });
    cliente.on('error', (error) => {
      if (!caido) logger.warn(`Redis no disponible: ${error.message}`);
      caido = true;
    });

    return cliente;
  },
};
