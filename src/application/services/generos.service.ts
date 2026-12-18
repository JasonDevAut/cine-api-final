import { Inject, Injectable } from '@nestjs/common';
import {
  CACHE_PORT,
  GENEROS_REPOSITORY,
  type CachePort,
  type Genero,
  type GenerosRepository,
} from '../../domain/index.js';
import { obtenerOCargar } from '../cache/cache-aside.js';
import { ClavesCache } from '../cache/claves-cache.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';

/** Catálogo de géneros (desde Redis; si no está, desde SQL Server). */
@Injectable()
export class GenerosService {
  constructor(
    @Inject(GENEROS_REPOSITORY) private readonly generos: GenerosRepository,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  listar(): Promise<Genero[]> {
    return obtenerOCargar(
      this.cache,
      ClavesCache.generos(),
      this.parametros.catalogoCacheTtlSeconds,
      () => this.generos.listar(),
    );
  }

  async existe(id: number): Promise<boolean> {
    return (await this.listar()).some((g) => g.id === id);
  }
}
