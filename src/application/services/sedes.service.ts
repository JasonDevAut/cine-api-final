import { Inject, Injectable } from '@nestjs/common';
import {
  CACHE_PORT,
  SEDES_REPOSITORY,
  type CachePort,
  type Sede,
  type SedesRepository,
} from '../../domain/index.js';
import { obtenerOCargar } from '../cache/cache-aside.js';
import { ClavesCache } from '../cache/claves-cache.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';

/** Catálogo de sedes (desde Redis; si no está, desde SQL Server). */
@Injectable()
export class SedesService {
  constructor(
    @Inject(SEDES_REPOSITORY) private readonly sedes: SedesRepository,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  listar(): Promise<Sede[]> {
    return obtenerOCargar(
      this.cache,
      ClavesCache.sedes(),
      this.parametros.catalogoCacheTtlSeconds,
      () => this.sedes.listar(),
    );
  }

  async existe(id: number): Promise<boolean> {
    return (await this.listar()).some((s) => s.id === id);
  }
}
