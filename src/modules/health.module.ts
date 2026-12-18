import { Module } from '@nestjs/common';
import { HealthService } from '../application/services/health.service.js';
import { INDICADORES_SALUD, type IndicadorSalud } from '../domain/index.js';
import { SqlServerHealthIndicator } from '../infrastructure/database/sql-server.health.js';
import { RedisHealthIndicator } from '../infrastructure/redis/redis.health.js';
import { HealthController } from '../presentation/controllers/health.controller.js';

@Module({
  controllers: [HealthController],
  providers: [
    HealthService,
    {
      provide: INDICADORES_SALUD,
      inject: [SqlServerHealthIndicator, RedisHealthIndicator],
      useFactory: (...indicadores: IndicadorSalud[]) => indicadores,
    },
  ],
})
export class HealthModule {}
