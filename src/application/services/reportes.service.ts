import { Inject, Injectable } from '@nestjs/common';
import {
  REPORTES_REPOSITORY,
  ValidacionError,
  type ReporteVentas,
  type ReportesRepository,
} from '../../domain/index.js';

@Injectable()
export class ReportesService {
  constructor(@Inject(REPORTES_REPOSITORY) private readonly reportes: ReportesRepository) {}

  /** Ventas de una fecha (por defecto, hoy en hora local). */
  ventas(fecha?: string): Promise<ReporteVentas> {
    const dia = fecha ?? hoy();
    if (Number.isNaN(new Date(`${dia}T00:00:00`).getTime()))
      throw new ValidacionError('fecha no es una fecha válida.');
    return this.reportes.ventasPorFecha(dia);
  }
}

function hoy(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
