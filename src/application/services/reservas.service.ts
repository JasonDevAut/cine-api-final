import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  BLOQUEO_BUTACAS_PORT,
  ConflictoError,
  EstadoReserva,
  esEstadoFinal,
  ExpiradoError,
  funcionIniciada,
  NoEncontradoError,
  NoProcesableError,
  ProhibidoError,
  RESERVAS_REPOSITORY,
  Rol,
  type BloqueoButacasPort,
  type Reserva,
  type ReservasRepository,
} from '../../domain/index.js';
import type { CrearReservaDto, ReservaCreadaDto } from '../dtos/reservas.dto.js';
import type { UsuarioAutenticado } from '../dtos/usuario-autenticado.js';
import { ResultadoSpFactory } from '../factories/resultado-sp.factory.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';
import { ButacasService } from './butacas.service.js';

@Injectable()
export class ReservasService {
  private readonly logger = new Logger('Reservas');

  constructor(
    @Inject(RESERVAS_REPOSITORY) private readonly reservas: ReservasRepository,
    @Inject(BLOQUEO_BUTACAS_PORT) private readonly bloqueos: BloqueoButacasPort,
    private readonly butacas: ButacasService,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  /**
   * Registra una reserva PENDIENTE de pago:
   * 1. Verifica en Redis que todas las butacas estén bloqueadas por ESTE cliente.
   * 2. sp_RegistrarReserva valida y graba en una transacción (todo o nada).
   * 3. Libera los bloqueos e invalida la caché del mapa.
   */
  async registrar(clienteId: number, dto: CrearReservaDto): Promise<ReservaCreadaDto> {
    const bloqueos = await this.bloqueos.obtenerBloqueos(dto.funcionId, dto.butacas);
    const sinBloqueoPropio = dto.butacas.filter((b) => bloqueos.get(b) !== clienteId);
    if (sinBloqueoPropio.length > 0) {
      throw new ConflictoError(
        `Primero debe bloquear las butacas (o su bloqueo venció / es de otro cliente): ${sinBloqueoPropio.join(', ')}.`,
        { butacas: sinBloqueoPropio },
      );
    }

    const resultado = await this.reservas.registrar({
      clienteId,
      funcionId: dto.funcionId,
      butacas: dto.butacas,
      minutosVencimiento: this.parametros.reservaVencimientoMinutos,
    });
    if (resultado.codigo !== 0 || !resultado.datos)
      throw ResultadoSpFactory.crearError(resultado.codigo, resultado.mensaje);

    await this.butacas.invalidarOcupadas(dto.funcionId);
    await this.bloqueos.liberar(dto.funcionId, clienteId, dto.butacas).catch((error: Error) => {
      // La reserva ya está grabada; los bloqueos vencerán solos por TTL
      this.logger.warn(
        `No se pudieron liberar los bloqueos de la reserva ${resultado.datos?.reservaId}: ${error.message}`,
      );
    });

    this.logger.log(
      `Reserva ${resultado.datos.reservaId} registrada (cliente ${clienteId}, función ${dto.funcionId}, butacas ${dto.butacas.join(',')})`,
    );
    return {
      reservaId: resultado.datos.reservaId,
      estado: EstadoReserva.Pendiente,
      montoTotal: resultado.datos.montoTotal,
      expiraEn: resultado.datos.expiraEn,
    };
  }

  misReservas(clienteId: number): Promise<Reserva[]> {
    return this.reservas.listarPorCliente(clienteId);
  }

  /** Detalle visible solo para el dueño o un administrador. */
  async detalle(id: number, usuario: UsuarioAutenticado): Promise<Reserva> {
    const reserva = await this.obtener(id);
    if (reserva.clienteId !== usuario.clienteId && !usuario.roles.includes(Rol.Admin)) {
      throw new ProhibidoError('La reserva pertenece a otro cliente.');
    }
    return reserva;
  }

  /** Cancela una reserva pendiente o pagada antes del inicio de la función y libera sus butacas. */
  async cancelar(id: number, clienteId: number): Promise<Reserva> {
    const reserva = await this.obtener(id);
    if (reserva.clienteId !== clienteId)
      throw new ProhibidoError('La reserva pertenece a otro cliente.');
    if (esEstadoFinal(reserva.estado))
      throw new ConflictoError(`La reserva ya está ${reserva.estado}.`);
    if (funcionIniciada({ fechaHoraInicio: reserva.fechaHoraFuncion })) {
      throw new NoProcesableError('La función ya empezó; la reserva no se puede cancelar.');
    }
    if (!(await this.reservas.cancelar(id))) {
      // Pendiente que venció justo ahora
      throw new ExpiradoError('La reserva venció y sus butacas ya fueron liberadas.');
    }

    await this.butacas.invalidarOcupadas(reserva.funcionId);
    this.logger.log(`Reserva ${id} cancelada por el cliente ${clienteId}`);
    return this.obtener(id);
  }

  /** Usado por el job programado: vence las pendientes expiradas. */
  async vencerPendientes(): Promise<number> {
    const { reservas, funciones } = await this.reservas.vencerPendientes();
    if (reservas > 0) await this.butacas.invalidarOcupadas(...funciones);
    return reservas;
  }

  private async obtener(id: number): Promise<Reserva> {
    const reserva = await this.reservas.buscarPorId(id);
    if (!reserva) throw new NoEncontradoError(`La reserva ${id} no existe.`);
    return reserva;
  }
}
