import type { MetodoPago } from '../enums/index.js';

export interface ReporteVentas {
  fecha: string;
  totalVendido: number;
  cantidadEntradas: number;
  cantidadPagos: number;
  porPelicula: { peliculaId: number; pelicula: string; entradas: number; total: number }[];
  porMetodo: { metodo: MetodoPago; pagos: number; total: number }[];
}
