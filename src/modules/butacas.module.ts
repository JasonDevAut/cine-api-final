import { Module } from '@nestjs/common';
import { ButacasService } from '../application/services/butacas.service.js';
import { BLOQUEO_BUTACAS_PORT } from '../domain/index.js';
import { RedisBloqueoButacasAdapter } from '../infrastructure/redis/redis-bloqueo-butacas.adapter.js';
import { ButacasController } from '../presentation/controllers/butacas.controller.js';
import { FuncionesModule } from './funciones.module.js';

/** Bloqueo temporal de butacas en Redis (scripts Lua) y mapa de butacas. */
@Module({
  imports: [FuncionesModule],
  controllers: [ButacasController],
  providers: [
    { provide: BLOQUEO_BUTACAS_PORT, useClass: RedisBloqueoButacasAdapter },
    ButacasService,
  ],
  exports: [BLOQUEO_BUTACAS_PORT, ButacasService],
})
export class ButacasModule {}
