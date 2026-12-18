import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import type sql from 'mssql';
import { MSSQL_POOL, mssqlPoolProvider } from '../infrastructure/database/mssql.provider.js';
import { SqlServerHealthIndicator } from '../infrastructure/database/sql-server.health.js';

@Global()
@Module({
  providers: [mssqlPoolProvider, SqlServerHealthIndicator],
  exports: [MSSQL_POOL, SqlServerHealthIndicator],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.close();
  }
}
