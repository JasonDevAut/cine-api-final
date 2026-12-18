import { Module } from '@nestjs/common';
import { ProcesadorPagoFactory } from '../application/factories/procesador-pago.factory.js';
import { PagosService } from '../application/services/pagos.service.js';
import { PAGOS_REPOSITORY, PROCESADORES_PAGO, type ProcesadorPago } from '../domain/index.js';
import {
  ProcesadorPlinSimulado,
  ProcesadorTarjetaSimulado,
  ProcesadorYapeSimulado,
} from '../infrastructure/payments/procesadores-simulados.js';
import { SqlPagosRepository } from '../infrastructure/persistence/sql-pagos.repository.js';
import { PagosController } from '../presentation/controllers/pagos.controller.js';
import { ButacasModule } from './butacas.module.js';
import { ReservasModule } from './reservas.module.js';

/** Pago simulado de reservas (sp_RegistrarPago) con un procesador por método. */
@Module({
  imports: [ReservasModule, ButacasModule],
  controllers: [PagosController],
  providers: [
    { provide: PAGOS_REPOSITORY, useClass: SqlPagosRepository },
    ProcesadorTarjetaSimulado,
    ProcesadorYapeSimulado,
    ProcesadorPlinSimulado,
    {
      provide: PROCESADORES_PAGO,
      inject: [ProcesadorTarjetaSimulado, ProcesadorYapeSimulado, ProcesadorPlinSimulado],
      useFactory: (...procesadores: ProcesadorPago[]) => procesadores,
    },
    ProcesadorPagoFactory,
    PagosService,
  ],
})
export class PagosModule {}
