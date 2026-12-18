import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ReservasService } from '../../application/services/reservas.service.js';

/**
 * Job programado (cada minuto): marca como 'vencida' toda reserva pendiente
 * cuyo plazo de pago terminó y libera sus butacas. Complementa la liberación
 * "perezosa" que hacen los stored procedures.
 */
@Injectable()
export class VencimientoReservasJob {
  private readonly logger = new Logger('VencimientoReservas');
  private ejecutando = false;

  constructor(private readonly reservas: ReservasService) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: 'vencimiento-reservas' })
  async ejecutar(): Promise<void> {
    if (this.ejecutando) return;
    this.ejecutando = true;
    try {
      const vencidas = await this.reservas.vencerPendientes();
      if (vencidas > 0) this.logger.log(`${vencidas} reserva(s) vencida(s); butacas liberadas.`);
    } catch (error) {
      this.logger.error(
        `Error al vencer reservas: ${(error as Error).message}`,
        (error as Error).stack,
      );
    } finally {
      this.ejecutando = false;
    }
  }
}
