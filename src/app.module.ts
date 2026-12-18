import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AuthModule } from './modules/auth.module.js';
import { ButacasModule } from './modules/butacas.module.js';
import { ClientesModule } from './modules/clientes.module.js';
import { ConfiguracionModule } from './modules/configuracion.module.js';
import { DatabaseModule } from './modules/database.module.js';
import { FuncionesModule } from './modules/funciones.module.js';
import { HealthModule } from './modules/health.module.js';
import { LoggingModule } from './modules/logging.module.js';
import { PeliculasModule } from './modules/peliculas.module.js';
import { RedisModule } from './modules/redis.module.js';
import { DomainExceptionFilter } from './presentation/filters/domain-exception.filter.js';
import { LoggerMiddleware } from './presentation/middleware/logger.middleware.js';
import { RequestValidationMiddleware } from './presentation/middleware/request-validation.middleware.js';

/**
 * Módulo raíz (PARTE 3 de 4: salas, funciones y butacas). Los módulos de `modules/` solo
 * cablean dependencias entre las capas (domain, application, infrastructure, presentation).
 */
@Module({
  imports: [
    // Infraestructura transversal
    ConfiguracionModule,
    LoggingModule,
    DatabaseModule,
    RedisModule,
    AuthModule,
    // Funcionalidad
    HealthModule,
    ClientesModule,
    PeliculasModule,
    FuncionesModule,
    ButacasModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: DomainExceptionFilter }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // Middleware: logging de peticiones y validación de Content-Type
    consumer.apply(LoggerMiddleware, RequestValidationMiddleware).forRoutes('{*ruta}');
  }
}
