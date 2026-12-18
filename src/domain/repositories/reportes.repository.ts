import type { ReporteVentas } from '../entities/index.js';

export const REPORTES_REPOSITORY = Symbol('REPORTES_REPOSITORY');
export interface ReportesRepository {
  ventasPorFecha(fecha: string): Promise<ReporteVentas>;
}
