import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../application/parametros.js';
import {
  APP_CONFIG,
  construirAppConfig,
  type AppConfig,
} from '../infrastructure/config/app-config.js';
import { esquemaEntorno } from '../infrastructure/config/env.validation.js';

/** Configuración tipada (APP_CONFIG) y parámetros de negocio para los services. */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      // entorno.ts ya cargó y validó el .env; aquí se aplican los valores por defecto
      ignoreEnvFile: true,
      validationSchema: esquemaEntorno,
    }),
  ],
  providers: [
    { provide: APP_CONFIG, inject: [ConfigService], useFactory: construirAppConfig },
    {
      provide: PARAMETROS_APLICACION,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig): ParametrosAplicacion => ({ ...config.negocio }),
    },
  ],
  exports: [APP_CONFIG, PARAMETROS_APLICACION],
})
export class ConfiguracionModule {}
