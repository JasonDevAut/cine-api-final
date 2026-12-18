import { Logger, type FactoryProvider } from '@nestjs/common';
import sql from 'mssql';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

export const MSSQL_POOL = Symbol('MSSQL_POOL');

const INTENTOS = 10;
const ESPERA_MS = 3000;

/**
 * Factory Pattern (useFactory): crea el pool de conexiones a SQL Server con
 * la configuración del .env. Reintenta mientras SQL Server termina de arrancar.
 */
export const mssqlPoolProvider: FactoryProvider<sql.ConnectionPool> = {
  provide: MSSQL_POOL,
  inject: [APP_CONFIG],
  useFactory: async (config: AppConfig) => {
    const logger = new Logger('SqlServer');
    const pool = new sql.ConnectionPool({
      server: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
      options: {
        encrypt: config.db.encrypt,
        trustServerCertificate: true,
        // Las fechas se guardan en hora local (America/Lima)
        useUTC: false,
        enableArithAbort: true,
      },
    });

    for (let intento = 1; ; intento++) {
      try {
        await pool.connect();
        logger.log(`Conectado a ${config.db.host}:${config.db.port}/${config.db.database}`);
        return pool;
      } catch (error) {
        if (intento >= INTENTOS) throw error;
        logger.warn(
          `SQL Server no responde (intento ${intento}/${INTENTOS}): ${(error as Error).message}`,
        );
        await new Promise((r) => setTimeout(r, ESPERA_MS));
      }
    }
  },
};
