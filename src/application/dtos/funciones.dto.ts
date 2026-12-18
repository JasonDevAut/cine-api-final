import { Type } from 'class-transformer';
import { IsIn, IsInt, IsISO8601, IsNumber, IsOptional, Matches, Max, Min } from 'class-validator';
import { Idioma } from '../../domain/index.js';

const IDIOMAS = Object.values(Idioma);

export class FiltroFuncionesDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  peliculaId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sedeId?: number;

  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'fecha debe tener el formato YYYY-MM-DD' })
  @IsISO8601({ strict: true }, { message: 'fecha no es una fecha válida' })
  fecha?: string;
}

export class CrearFuncionDto {
  @IsInt()
  @Min(1)
  peliculaId: number;

  @IsInt()
  @Min(1)
  salaId: number;

  /** Fecha y hora local de inicio, p. ej. "2026-12-20T19:30:00". */
  @IsISO8601(
    { strict: true },
    { message: 'fechaHoraInicio debe ser una fecha ISO 8601 (2026-12-20T19:30:00)' },
  )
  fechaHoraInicio: string;

  @IsIn(IDIOMAS, { message: `idioma debe ser uno de: ${IDIOMAS.join(', ')}` })
  idioma: Idioma;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999)
  precioBase: number;
}

export class ActualizarFuncionDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  peliculaId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  salaId?: number;

  @IsOptional()
  @IsISO8601(
    { strict: true },
    { message: 'fechaHoraInicio debe ser una fecha ISO 8601 (2026-12-20T19:30:00)' },
  )
  fechaHoraInicio?: string;

  @IsOptional()
  @IsIn(IDIOMAS, { message: `idioma debe ser uno de: ${IDIOMAS.join(', ')}` })
  idioma?: Idioma;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999)
  precioBase?: number;
}
