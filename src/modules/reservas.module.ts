import { Module } from '@nestjs/common';
import { ReservasService } from '../application/services/reservas.service.js';
import { RESERVAS_REPOSITORY } from '../domain/index.js';
import { SqlReservasRepository } from '../infrastructure/persistence/sql-reservas.repository.js';
import { VencimientoReservasJob } from '../infrastructure/scheduler/vencimiento-reservas.job.js';
import { ReservasController } from '../presentation/controllers/reservas.controller.js';
import { ButacasModule } from './butacas.module.js';

/** Reservas (sp_RegistrarReserva) y vencimiento programado. */
@Module({
  imports: [ButacasModule],
  controllers: [ReservasController],
  providers: [
    { provide: RESERVAS_REPOSITORY, useClass: SqlReservasRepository },
    ReservasService,
    VencimientoReservasJob,
  ],
  exports: [RESERVAS_REPOSITORY],
})
export class ReservasModule {}
