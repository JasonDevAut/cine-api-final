import type { MetodoPago } from '../enums/index.js';

export interface ResultadoProcesamiento {
  aprobado: boolean;
  codigoOperacion: string;
  mensaje: string;
}

/** Procesador de un método de pago (simulado: no hay pasarela real). */
export interface ProcesadorPago {
  readonly metodo: MetodoPago;
  procesar(params: { reservaId: number; monto: number }): Promise<ResultadoProcesamiento>;
}

export const PROCESADORES_PAGO = Symbol('PROCESADORES_PAGO');
