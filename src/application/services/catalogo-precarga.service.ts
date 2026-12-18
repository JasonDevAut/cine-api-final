import { Inject, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import {
  CACHE_PORT,
  GENEROS_REPOSITORY,
  PELICULAS_REPOSITORY,
  SALAS_REPOSITORY,
  SEDES_REPOSITORY,
  type CachePort,
  type GenerosRepository,
  type PeliculasRepository,
  type SalasRepository,
  type SedesRepository,
} from '../../domain/index.js';
import { ClavesCache } from '../cache/claves-cache.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';

/**
 * Precarga los catálogos en Redis al arrancar la API, para que desde la
 * primera petición se sirvan desde memoria. Si Redis no está disponible la
 * API arranca igual y los catálogos se leen de SQL Server.
 */
@Injectable()
export class CatalogoPrecargaService implements OnApplicationBootstrap {
  private readonly logger = new Logger('CatalogoPrecarga');

  constructor(
    @Inject(GENEROS_REPOSITORY) private readonly generos: GenerosRepository,
    @Inject(SEDES_REPOSITORY) private readonly sedes: SedesRepository,
    @Inject(PELICULAS_REPOSITORY) private readonly peliculas: PeliculasRepository,
    @Inject(SALAS_REPOSITORY) private readonly salas: SalasRepository,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.precargar();
  }

  async precargar(): Promise<void> {
    const inicio = Date.now();
    if (!(await this.cache.disponible(5000))) {
      this.logger.warn(
        'Redis no disponible: los catálogos se servirán desde SQL Server hasta que vuelva.',
      );
      return;
    }

    try {
      const [generos, sedes, peliculas, salas] = await Promise.all([
        this.generos.listar(),
        this.sedes.listar(),
        this.peliculas.listarActivas(),
        this.salas.listar(),
      ]);
      const butacasPorSala = await Promise.all(salas.map((s) => this.salas.listarButacas(s.id)));

      const entradas = [
        { clave: ClavesCache.generos(), valor: generos },
        { clave: ClavesCache.sedes(), valor: sedes },
        { clave: ClavesCache.peliculas(), valor: peliculas },
        ...peliculas.map((p) => ({ clave: ClavesCache.pelicula(p.id), valor: p })),
        { clave: ClavesCache.salas(), valor: salas },
        ...salas.map((s, i) => ({
          clave: ClavesCache.butacasSala(s.id),
          valor: butacasPorSala[i],
        })),
      ];

      const ok = await this.cache.guardarVarios(entradas, this.parametros.catalogoCacheTtlSeconds);
      if (ok) {
        this.logger.log(
          `Catálogos precargados en Redis: ${entradas.length} claves en ${Date.now() - inicio} ms`,
        );
      } else {
        this.logger.warn(
          'No se pudieron precargar los catálogos en Redis; se cargarán bajo demanda.',
        );
      }
    } catch (error) {
      this.logger.warn(`Error al precargar catálogos: ${(error as Error).message}`);
    }
  }
}
