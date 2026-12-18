import type { Reserva } from '../entities/index.js';
import type { ResultadoSp } from './resultado-sp.js';

export interface ReservaRegistrada {
  reservaId: number;
  montoTotal: number;
  expiraEn: Date;
}

export const RESERVAS_REPOSITORY = Symbol('RESERVAS_REPOSITORY');
export interface ReservasRepository {
  /** Ejecuta sp_RegistrarReserva. */
  registrar(params: {
    clienteId: number;
    funcionId: number;
    butacas: number[];
    minutosVencimiento: number;
  }): Promise<ResultadoSp<ReservaRegistrada>>;
  listarPorCliente(clienteId: number): Promise<Reserva[]>;
  buscarPorId(id: number): Promise<Reserva | null>;
  /** Pasa la reserva a 'cancelada' y libera sus butacas. Devuelve false si ya no estaba activa. */
  cancelar(id: number): Promise<boolean>;
  /** Marca como 'vencida' toda pendiente expirada y libera sus butacas. Devuelve las funciones afectadas. */
  vencerPendientes(): Promise<{ reservas: number; funciones: number[] }>;
}
