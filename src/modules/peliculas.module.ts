import { Module } from '@nestjs/common';
import { GenerosService } from '../application/services/generos.service.js';
import { PeliculasService } from '../application/services/peliculas.service.js';
import { SedesService } from '../application/services/sedes.service.js';
import { GENEROS_REPOSITORY, PELICULAS_REPOSITORY, SEDES_REPOSITORY } from '../domain/index.js';
import { SqlGenerosRepository } from '../infrastructure/persistence/sql-generos.repository.js';
import { SqlPeliculasRepository } from '../infrastructure/persistence/sql-peliculas.repository.js';
import { SqlSedesRepository } from '../infrastructure/persistence/sql-sedes.repository.js';
import { GenerosController } from '../presentation/controllers/generos.controller.js';
import { PeliculasController } from '../presentation/controllers/peliculas.controller.js';
import { SedesController } from '../presentation/controllers/sedes.controller.js';

/** Catálogo de géneros, sedes y películas (cartelera). */
@Module({
  controllers: [GenerosController, SedesController, PeliculasController],
  providers: [
    // Repository Pattern + DI: el service depende de la interfaz (token), no de SQL Server
    { provide: GENEROS_REPOSITORY, useClass: SqlGenerosRepository },
    { provide: SEDES_REPOSITORY, useClass: SqlSedesRepository },
    { provide: PELICULAS_REPOSITORY, useClass: SqlPeliculasRepository },
    GenerosService,
    SedesService,
    PeliculasService,
  ],
  exports: [SedesService, GENEROS_REPOSITORY, SEDES_REPOSITORY, PELICULAS_REPOSITORY],
})
export class PeliculasModule {}
