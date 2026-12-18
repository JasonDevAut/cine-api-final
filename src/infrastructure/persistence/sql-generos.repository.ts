import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type { Genero, GenerosRepository } from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';

@Injectable()
export class SqlGenerosRepository implements GenerosRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async listar(): Promise<Genero[]> {
    const r = await this.pool
      .request()
      .query<Genero>('SELECT id, nombre FROM dbo.Genero ORDER BY nombre');
    return r.recordset;
  }

  async existe(id: number): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query('SELECT 1 AS x FROM dbo.Genero WHERE id = @id');
    return r.recordset.length > 0;
  }
}
