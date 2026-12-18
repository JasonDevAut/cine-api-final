import type { ConfigService } from '@nestjs/config';

/** Configuración tipada de la aplicación (construida desde el .env ya validado). */
export interface AppConfig {
  nodeEnv: 'development' | 'production';
  port: number;
  db: {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
    encrypt: boolean;
  };
  redis: { url: string };
  negocio: {
    seatLockTtlSeconds: number;
    reservaVencimientoMinutos: number;
    catalogoCacheTtlSeconds: number;
  };
  logDir: string;
  entra: { tenantId: string; clientId: string };
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function construirAppConfig(config: ConfigService): AppConfig {
  const leer = <T>(clave: string): T => config.getOrThrow<T>(clave);
  return {
    nodeEnv: leer('NODE_ENV'),
    port: Number(leer('PORT')),
    db: {
      host: leer('DB_HOST'),
      port: Number(leer('DB_PORT')),
      user: leer('DB_USER'),
      password: leer('DB_PASSWORD'),
      database: leer('DB_NAME'),
      encrypt: String(leer('DB_ENCRYPT')) === 'true',
    },
    redis: { url: leer('REDIS_URL') },
    negocio: {
      seatLockTtlSeconds: Number(leer('SEAT_LOCK_TTL_SECONDS')),
      reservaVencimientoMinutos: Number(leer('RESERVA_VENCIMIENTO_MINUTOS')),
      catalogoCacheTtlSeconds: Number(leer('CATALOGO_CACHE_TTL_SECONDS')),
    },
    logDir: leer('LOG_DIR'),
    entra: { tenantId: leer('ENTRA_TENANT_ID'), clientId: leer('ENTRA_CLIENT_ID') },
  };
}
