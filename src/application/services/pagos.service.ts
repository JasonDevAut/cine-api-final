import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ConflictoError,
  EstadoReserva,
  NoEncontradoError,
  PAGOS_REPOSITORY,
  ProhibidoError,
  RESERVAS_REPOSITORY,
  ValidacionError,
  type MetodoPago,
  type PagosRepository,
  type ReservasRepository,
} from '../../domain/index.js';
import type { PagoRespuestaDto } from '../dtos/pagos.dto.js';
import { ProcesadorPagoFactory } from '../factories/procesador-pago.factory.js';
import { ResultadoSpFactory } from '../factories/resultado-sp.factory.js';
import { ButacasService } from './butacas.service.js';

/** Pago SIMULADO de reservas: no se integra una pasarela real. */
@Injectable()
export class PagosService {
  private readonly logger = new Logger('Pagos');

  constructor(
    @Inject(RESERVAS_REPOSITORY) private readonly reservas: ReservasRepository,
    @Inject(PAGOS_REPOSITORY) private readonly pagos: PagosRepository,
    private readonly procesadores: ProcesadorPagoFactory,
    private readonly butacas: ButacasService,
  ) {}

  async pagar(reservaId: number, clienteId: number, metodo: MetodoPago): Promise<PagoRespuestaDto> {
    const reserva = await this.reservas.buscarPorId(reservaId);
    if (!reserva) throw new NoEncontradoError(`La reserva ${reservaId} no existe.`);
    if (reserva.clienteId !== clienteId)
      throw new ProhibidoError('La reserva pertenece a otro cliente.');
    if (reserva.estado !== EstadoReserva.Pendiente) {
      throw new ConflictoError(`La reserva no está pendiente (estado: ${reserva.estado}).`);
    }

    // Factory: el procesador depende del método elegido
    const autorizacion = await this.procesadores
      .crear(metodo)
      .procesar({ reservaId, monto: reserva.montoTotal });
    if (!autorizacion.aprobado)
      throw new ValidacionError(`Pago rechazado: ${autorizacion.mensaje}`);

    // El SP es la autoridad: vuelve a validar dueño, estado y vencimiento (410) en una transacción
    const resultado = await this.pagos.registrar({
      reservaId,
      clienteId,
      metodo,
      codigoOperacion: autorizacion.codigoOperacion,
    });
    if (resultado.codigo !== 0 || !resultado.datos) {
      this.logger.warn(
        `Autorización simulada ${autorizacion.codigoOperacion} anulada: ${resultado.mensaje}`,
      );
      if (resultado.codigo === 410) await this.butacas.invalidarOcupadas(reserva.funcionId);
      throw ResultadoSpFactory.crearError(resultado.codigo, resultado.mensaje);
    }

    await this.butacas.invalidarOcupadas(reserva.funcionId);
    this.logger.log(`Reserva ${reservaId} pagada con ${metodo} (${autorizacion.codigoOperacion})`);
    return {
      reservaId,
      estado: EstadoReserva.Pagada,
      codigoQr: resultado.datos.codigoQr,
      monto: resultado.datos.monto,
      metodo,
      codigoOperacion: autorizacion.codigoOperacion,
    };
  }
}
