import { Module } from '@nestjs/common';
import { ClientesService } from '../application/services/clientes.service.js';
import { CLIENTES_REPOSITORY } from '../domain/index.js';
import { SqlClientesRepository } from '../infrastructure/persistence/sql-clientes.repository.js';
import { ClientesController } from '../presentation/controllers/clientes.controller.js';

@Module({
  controllers: [ClientesController],
  providers: [ClientesService, { provide: CLIENTES_REPOSITORY, useClass: SqlClientesRepository }],
  exports: [ClientesService],
})
export class ClientesModule {}
