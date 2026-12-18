import { Inject, Injectable } from '@nestjs/common';
import {
  CACHE_PORT,
  NoEncontradoError,
  PELICULAS_REPOSITORY,
  ValidacionError,
  type CachePort,
  type Pelicula,
  type PeliculasRepository,
} from '../../domain/index.js';
import { obtenerOCargar } from '../cache/cache-aside.js';
import { ClavesCache } from '../cache/claves-cache.js';
import type { ActualizarPeliculaDto, CrearPeliculaDto } from '../dtos/peliculas.dto.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';
import { GenerosService } from './generos.service.js';

@Injectable()
export class PeliculasService {
  constructor(
    @Inject(PELICULAS_REPOSITORY) private readonly peliculas: PeliculasRepository,
    private readonly generos: GenerosService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  /** Cartelera: películas activas (desde Redis; si no está, desde SQL Server). */
  listar(): Promise<Pelicula[]> {
    return obtenerOCargar(this.cache, ClavesCache.peliculas(), this.ttl, () =>
      this.peliculas.listarActivas(),
    );
  }

  /** Detalle de una película activa. */
  async obtener(id: number): Promise<Pelicula> {
    const pelicula = await obtenerOCargar(this.cache, ClavesCache.pelicula(id), this.ttl, () =>
      this.peliculas.buscarPorId(id),
    );
    if (!pelicula?.activo) throw new NoEncontradoError(`La película ${id} no existe.`);
    return pelicula;
  }

  async crear(dto: CrearPeliculaDto): Promise<Pelicula> {
    await this.validarGenero(dto.generoId);
    const pelicula = await this.peliculas.crear({
      titulo: dto.titulo,
      sinopsis: dto.sinopsis ?? null,
      duracionMin: dto.duracionMin,
      clasificacion: dto.clasificacion,
      generoId: dto.generoId,
      posterUrl: dto.posterUrl ?? null,
    });
    await this.invalidar(pelicula.id);
    return pelicula;
  }

  async actualizar(id: number, dto: ActualizarPeliculaDto): Promise<Pelicula> {
    if (Object.values(dto).every((v) => v === undefined))
      throw new ValidacionError('No se envió ningún campo para actualizar.');
    if (dto.generoId !== undefined) await this.validarGenero(dto.generoId);

    const pelicula = await this.peliculas.actualizar(id, dto);
    if (!pelicula) throw new NoEncontradoError(`La película ${id} no existe.`);
    await this.invalidar(id);
    return pelicula;
  }

  /** Baja lógica (activo = 0): conserva el historial de funciones y reservas. */
  async darDeBaja(id: number): Promise<void> {
    if (!(await this.peliculas.darDeBaja(id)))
      throw new NoEncontradoError(`La película ${id} no existe.`);
    await this.invalidar(id);
  }

  private async validarGenero(generoId: number): Promise<void> {
    if (!(await this.generos.existe(generoId)))
      throw new NoEncontradoError(`El género ${generoId} no existe.`);
  }

  /** La siguiente lectura ya refleja el cambio. */
  private async invalidar(id: number): Promise<void> {
    await this.cache.eliminar(ClavesCache.peliculas(), ClavesCache.pelicula(id));
    await this.cache.eliminarPorPrefijo(ClavesCache.prefijoCartelera);
  }

  private get ttl(): number {
    return this.parametros.catalogoCacheTtlSeconds;
  }
}
