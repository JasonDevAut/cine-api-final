import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type { Sede, SedesRepository } from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';

@Injectable()
export class SqlSedesRepository implements SedesRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async listar(): Promise<Sede[]> {
    const r = await this.pool
      .request()
      .query<Sede>('SELECT id, nombre, direccion, distrito FROM dbo.Sede ORDER BY id');
    return r.recordset;
  }

  async existe(id: number): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query('SELECT 1 AS x FROM dbo.Sede WHERE id = @id');
    return r.recordset.length > 0;
  }
}
