import { IsIn } from 'class-validator';
import { MetodoPago, type EstadoReserva } from '../../domain/index.js';

const METODOS = Object.values(MetodoPago);

export class PagarReservaDto {
  @IsIn(METODOS, { message: `metodo debe ser uno de: ${METODOS.join(', ')}` })
  metodo: MetodoPago;
}

/* ------------------------------------------------------- DTOs de salida */
export interface PagoRespuestaDto {
  reservaId: number;
  estado: EstadoReserva;
  codigoQr: string;
  monto: number;
  metodo: MetodoPago;
  codigoOperacion: string;
}
