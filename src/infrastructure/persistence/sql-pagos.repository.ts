import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type {
  MetodoPago,
  PagoRegistrado,
  PagosRepository,
  ResultadoSp,
} from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';

@Injectable()
export class SqlPagosRepository implements PagosRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async registrar(params: {
    reservaId: number;
    clienteId: number;
    metodo: MetodoPago;
    codigoOperacion: string;
  }): Promise<ResultadoSp<PagoRegistrado>> {
    const r = await this.pool
      .request()
      .input('ReservaId', sql.Int, params.reservaId)
      .input('ClienteId', sql.Int, params.clienteId)
      .input('Metodo', sql.VarChar(10), params.metodo)
      .input('CodigoOperacion', sql.VarChar(50), params.codigoOperacion)
      .output('CodigoQr', sql.VarChar(40))
      .output('Monto', sql.Decimal(10, 2))
      .output('Codigo', sql.Int)
      .output('Mensaje', sql.NVarChar(200))
      .execute('dbo.sp_RegistrarPago');

    const o = r.output as { CodigoQr: string; Monto: number; Codigo: number; Mensaje: string };
    return {
      codigo: o.Codigo,
      mensaje: o.Mensaje,
      datos: o.Codigo === 0 ? { codigoQr: o.CodigoQr, monto: Number(o.Monto) } : null,
    };
  }
}
