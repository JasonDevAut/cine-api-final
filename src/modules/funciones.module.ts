import { Module } from '@nestjs/common';
import { CatalogoPrecargaService } from '../application/services/catalogo-precarga.service.js';
import { FuncionesService } from '../application/services/funciones.service.js';
import { SalasService } from '../application/services/salas.service.js';
import { FUNCIONES_REPOSITORY, SALAS_REPOSITORY } from '../domain/index.js';
import { SqlFuncionesRepository } from '../infrastructure/persistence/sql-funciones.repository.js';
import { SqlSalasRepository } from '../infrastructure/persistence/sql-salas.repository.js';
import { FuncionesController } from '../presentation/controllers/funciones.controller.js';
import { SalasController } from '../presentation/controllers/salas.controller.js';
import { PeliculasModule } from './peliculas.module.js';

/** Salas, funciones y precarga de los catálogos en Redis. */
@Module({
  imports: [PeliculasModule],
  controllers: [SalasController, FuncionesController],
  providers: [
    { provide: SALAS_REPOSITORY, useClass: SqlSalasRepository },
    { provide: FUNCIONES_REPOSITORY, useClass: SqlFuncionesRepository },
    SalasService,
    FuncionesService,
    CatalogoPrecargaService,
  ],
  exports: [SalasService, FUNCIONES_REPOSITORY],
})
export class FuncionesModule {}
