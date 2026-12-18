import { ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsInt, Min } from 'class-validator';
import { MAX_BUTACAS_POR_RESERVA, type EstadoReserva } from '../../domain/index.js';

export class CrearReservaDto {
  @IsInt()
  @Min(1)
  funcionId: number;

  @IsArray()
  @ArrayMinSize(1, { message: 'Debe indicar al menos una butaca' })
  @ArrayMaxSize(MAX_BUTACAS_POR_RESERVA, { message: `Máximo ${MAX_BUTACAS_POR_RESERVA} butacas` })
  @ArrayUnique({ message: 'La lista de butacas tiene IDs repetidos' })
  @IsInt({ each: true })
  @Min(1, { each: true })
  butacas: number[];
}

/* ------------------------------------------------------- DTOs de salida */
export interface ReservaCreadaDto {
  reservaId: number;
  estado: EstadoReserva;
  montoTotal: number;
  expiraEn: Date;
}
