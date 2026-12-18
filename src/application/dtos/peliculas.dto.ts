import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Clasificacion } from '../../domain/index.js';

const CLASIFICACIONES = Object.values(Clasificacion);

export class CrearPeliculaDto {
  @IsString()
  @Length(1, 150)
  titulo: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  sinopsis?: string;

  @IsInt()
  @Min(1)
  @Max(400)
  duracionMin: number;

  @IsIn(CLASIFICACIONES, {
    message: `clasificacion debe ser uno de: ${CLASIFICACIONES.join(', ')}`,
  })
  clasificacion: Clasificacion;

  @IsInt()
  @Min(1)
  generoId: number;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  posterUrl?: string;
}

export class ActualizarPeliculaDto {
  @IsOptional()
  @IsString()
  @Length(1, 150)
  titulo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  sinopsis?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(400)
  duracionMin?: number;

  @IsOptional()
  @IsIn(CLASIFICACIONES, {
    message: `clasificacion debe ser uno de: ${CLASIFICACIONES.join(', ')}`,
  })
  clasificacion?: Clasificacion;

  @IsOptional()
  @IsInt()
  @Min(1)
  generoId?: number;

  @IsOptional()
  @IsUrl({ require_protocol: true })
  @MaxLength(500)
  posterUrl?: string;
}
