import { Inject, Injectable } from '@nestjs/common';
import type sql from 'mssql';
import type { IndicadorSalud } from '../../domain/index.js';
import { MSSQL_POOL } from './mssql.provider.js';

@Injectable()
export class SqlServerHealthIndicator implements IndicadorSalud {
  readonly nombre = 'sqlServer';

  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async verificar(): Promise<boolean> {
    try {
      await this.pool.request().query('SELECT 1 AS ok');
      return true;
    } catch {
      return false;
    }
  }
}
