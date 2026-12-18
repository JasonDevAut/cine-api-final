import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type { ReporteVentas, ReportesRepository } from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';

@Injectable()
export class SqlReportesRepository implements ReportesRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  /** Ventas de reservas pagadas (las canceladas después del pago no cuentan). */
  async ventasPorFecha(fecha: string): Promise<ReporteVentas> {
    const r = await this.pool.request().input('fecha', sql.VarChar(10), fecha).query(`
      DECLARE @Dia DATE = CAST(@fecha AS DATE);
      DECLARE @Ventas TABLE (reserva_id INT PRIMARY KEY, pelicula_id INT, pelicula NVARCHAR(150), metodo VARCHAR(10), monto DECIMAL(10,2));

      INSERT INTO @Ventas
      SELECT pa.reserva_id, p.id, p.titulo, pa.metodo, pa.monto
      FROM dbo.Pago pa
      JOIN dbo.Reserva r  ON r.id = pa.reserva_id
      JOIN dbo.Funcion f  ON f.id = r.funcion_id
      JOIN dbo.Pelicula p ON p.id = f.pelicula_id
      WHERE r.estado = 'pagada' AND pa.fecha >= @Dia AND pa.fecha < DATEADD(DAY, 1, @Dia);

      SELECT ISNULL(SUM(v.monto), 0) AS totalVendido,
             COUNT(*) AS cantidadPagos,
             (SELECT COUNT(*) FROM dbo.DetalleReserva d JOIN @Ventas x ON x.reserva_id = d.reserva_id WHERE d.activa = 1) AS cantidadEntradas
      FROM @Ventas v;

      SELECT v.pelicula_id AS peliculaId, v.pelicula, SUM(v.monto) AS total,
             (SELECT COUNT(*) FROM dbo.DetalleReserva d JOIN @Ventas x ON x.reserva_id = d.reserva_id
               WHERE d.activa = 1 AND x.pelicula_id = v.pelicula_id) AS entradas
      FROM @Ventas v
      GROUP BY v.pelicula_id, v.pelicula
      ORDER BY total DESC;

      SELECT v.metodo, COUNT(*) AS pagos, SUM(v.monto) AS total
      FROM @Ventas v
      GROUP BY v.metodo
      ORDER BY total DESC;`);

    type Totales = { totalVendido: number; cantidadPagos: number; cantidadEntradas: number };
    const [totales, porPelicula, porMetodo] = r.recordsets as unknown as [
      Totales[],
      ReporteVentas['porPelicula'],
      ReporteVentas['porMetodo'],
    ];
    return {
      fecha,
      totalVendido: Number(totales[0].totalVendido),
      cantidadEntradas: totales[0].cantidadEntradas,
      cantidadPagos: totales[0].cantidadPagos,
      porPelicula: porPelicula.map((p) => ({ ...p, total: Number(p.total) })),
      porMetodo: porMetodo.map((m) => ({ ...m, total: Number(m.total) })),
    };
  }
}
