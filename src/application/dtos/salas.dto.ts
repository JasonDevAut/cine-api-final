import {
  ArrayUnique,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { TipoSala } from '../../domain/index.js';

const TIPOS_SALA = Object.values(TipoSala);

export class CrearSalaDto {
  @IsInt()
  @Min(1)
  sedeId: number;

  @IsString()
  @Length(1, 50)
  nombre: string;

  @IsIn(TIPOS_SALA, { message: `tipo debe ser uno de: ${TIPOS_SALA.join(', ')}` })
  tipo: TipoSala;

  /** Cantidad de filas (A, B, C…). */
  @IsInt()
  @Min(1)
  @Max(26)
  filas: number;

  /** Butacas por fila. */
  @IsInt()
  @Min(1)
  @Max(50)
  columnas: number;

  /** Filas preferenciales (por defecto, las dos últimas). */
  @IsOptional()
  @ArrayUnique()
  @Matches(/^[A-Z]$/, {
    each: true,
    message: 'cada fila preferencial debe ser una letra mayúscula',
  })
  filasPreferenciales?: string[];
}

export class ActualizarSalaDto {
  @IsOptional()
  @IsString()
  @Length(1, 50)
  nombre?: string;

  @IsOptional()
  @IsIn(TIPOS_SALA, { message: `tipo debe ser uno de: ${TIPOS_SALA.join(', ')}` })
  tipo?: TipoSala;
}
