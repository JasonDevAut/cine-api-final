import type { MetodoPago } from '../enums/index.js';
import type { ResultadoSp } from './resultado-sp.js';

export interface PagoRegistrado {
  codigoQr: string;
  monto: number;
}

export const PAGOS_REPOSITORY = Symbol('PAGOS_REPOSITORY');
export interface PagosRepository {
  /** Ejecuta sp_RegistrarPago. */
  registrar(params: {
    reservaId: number;
    clienteId: number;
    metodo: MetodoPago;
    codigoOperacion: string;
  }): Promise<ResultadoSp<PagoRegistrado>>;
}
