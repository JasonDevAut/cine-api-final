import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';
import { MAX_BUTACAS_POR_RESERVA, type EstadoButaca } from '../../domain/index.js';

export class BloquearButacasDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Debe indicar al menos una butaca' })
  @ArrayMaxSize(MAX_BUTACAS_POR_RESERVA, { message: `Máximo ${MAX_BUTACAS_POR_RESERVA} butacas` })
  @ArrayUnique({ message: 'La lista de butacas tiene IDs repetidos' })
  @IsInt({ each: true })
  @Min(1, { each: true })
  butacas: number[];
}

export class LiberarButacasDto {
  /** Si no se envía, se liberan todas las butacas bloqueadas por el cliente en la función. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_BUTACAS_POR_RESERVA)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  butacas?: number[];
}

/* ------------------------------------------------------- DTOs de salida */
export interface BloqueoRespuestaDto {
  funcionId: number;
  butacas: number[];
  expiraEn: Date;
  ttlSegundos: number;
}

export interface ButacaMapaDto {
  id: number;
  fila: string;
  numero: number;
  tipo: string;
  precio: number;
  estado: EstadoButaca;
}

export interface MapaButacasDto {
  funcionId: number;
  pelicula: string;
  sala: string;
  sede: string;
  fechaHoraInicio: Date;
  resumen: Record<EstadoButaca, number>;
  /** false si Redis no respondió: los bloqueos no se muestran. */
  bloqueosDisponibles: boolean;
  butacas: ButacaMapaDto[];
}
