import { Inject, Injectable } from '@nestjs/common';
import {
  CACHE_PORT,
  ConflictoError,
  FUNCIONES_REPOSITORY,
  funcionIniciada,
  NoEncontradoError,
  NoProcesableError,
  PELICULAS_REPOSITORY,
  ValidacionError,
  type CachePort,
  type DatosFuncion,
  type Funcion,
  type FuncionesRepository,
  type PeliculasRepository,
} from '../../domain/index.js';
import { obtenerOCargar } from '../cache/cache-aside.js';
import { ClavesCache, TtlCache } from '../cache/claves-cache.js';
import type {
  ActualizarFuncionDto,
  CrearFuncionDto,
  FiltroFuncionesDto,
} from '../dtos/funciones.dto.js';
import { SalasService } from './salas.service.js';

@Injectable()
export class FuncionesService {
  constructor(
    @Inject(FUNCIONES_REPOSITORY) private readonly funciones: FuncionesRepository,
    @Inject(PELICULAS_REPOSITORY) private readonly peliculas: PeliculasRepository,
    private readonly salas: SalasService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
  ) {}

  /** Funciones próximas filtradas (cacheadas 300 s por combinación de filtros). */
  listar(filtro: FiltroFuncionesDto): Promise<Funcion[]> {
    return obtenerOCargar(
      this.cache,
      ClavesCache.cartelera(filtro),
      TtlCache.carteleraSegundos,
      () => this.funciones.listarProximas(filtro),
    );
  }

  async obtener(id: number): Promise<Funcion> {
    const funcion = await this.funciones.buscarPorId(id);
    if (!funcion) throw new NoEncontradoError(`La función ${id} no existe.`);
    return funcion;
  }

  async crear(dto: CrearFuncionDto): Promise<Funcion> {
    const datos: DatosFuncion = {
      peliculaId: dto.peliculaId,
      salaId: dto.salaId,
      fechaHoraInicio: aFecha(dto.fechaHoraInicio),
      idioma: dto.idioma,
      precioBase: dto.precioBase,
    };
    await this.validar(datos);
    const funcion = await this.funciones.crear(datos);
    await this.cache.eliminarPorPrefijo(ClavesCache.prefijoCartelera);
    return funcion;
  }

  async actualizar(id: number, dto: ActualizarFuncionDto): Promise<Funcion> {
    if (Object.values(dto).every((v) => v === undefined))
      throw new ValidacionError('No se envió ningún campo para actualizar.');

    const actual = await this.obtener(id);
    if (funcionIniciada(actual))
      throw new NoProcesableError('La función ya empezó y no se puede modificar.');

    const cambios: Partial<DatosFuncion> = {
      peliculaId: dto.peliculaId,
      salaId: dto.salaId,
      fechaHoraInicio: dto.fechaHoraInicio ? aFecha(dto.fechaHoraInicio) : undefined,
      idioma: dto.idioma,
      precioBase: dto.precioBase,
    };

    if (
      cambios.salaId !== undefined &&
      cambios.salaId !== actual.salaId &&
      (await this.funciones.tieneReservasActivas(id))
    ) {
      throw new ConflictoError('No se puede cambiar la sala de una función con reservas activas.');
    }

    await this.validar(
      {
        peliculaId: cambios.peliculaId ?? actual.peliculaId,
        salaId: cambios.salaId ?? actual.salaId,
        fechaHoraInicio: cambios.fechaHoraInicio ?? actual.fechaHoraInicio,
        idioma: cambios.idioma ?? actual.idioma,
        precioBase: cambios.precioBase ?? actual.precioBase,
      },
      id,
    );

    const funcion = (await this.funciones.actualizar(id, cambios))!;
    await this.cache.eliminarPorPrefijo(ClavesCache.prefijoCartelera);
    await this.cache.eliminar(ClavesCache.ocupadas(id));
    return funcion;
  }

  async eliminar(id: number): Promise<void> {
    await this.obtener(id);
    if (await this.funciones.tieneReservasActivas(id)) {
      throw new ConflictoError(
        'La función tiene reservas pendientes o pagadas y no se puede eliminar.',
      );
    }
    await this.funciones.eliminar(id);
    await this.cache.eliminarPorPrefijo(ClavesCache.prefijoCartelera);
    await this.cache.eliminar(ClavesCache.ocupadas(id));
  }

  /** Película activa, sala existente, inicio futuro y sin cruce con otra función de la sala. */
  private async validar(datos: DatosFuncion, excluirId?: number): Promise<void> {
    const pelicula = await this.peliculas.buscarPorId(datos.peliculaId);
    if (!pelicula?.activo)
      throw new NoEncontradoError(`La película ${datos.peliculaId} no existe.`);
    await this.salas.obtener(datos.salaId);

    if (datos.fechaHoraInicio.getTime() <= Date.now()) {
      throw new ValidacionError('La función debe programarse en una fecha y hora futura.');
    }

    const fin = new Date(datos.fechaHoraInicio.getTime() + pelicula.duracionMin * 60_000);
    if (
      await this.funciones.existeSolapamiento(datos.salaId, datos.fechaHoraInicio, fin, excluirId)
    ) {
      throw new ConflictoError('La sala ya tiene otra función en ese horario.');
    }
  }
}

/** "2026-12-20T19:30:00" se interpreta como hora local (America/Lima). */
function aFecha(valor: string): Date {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime()))
    throw new ValidacionError('fechaHoraInicio no es una fecha válida.');
  return fecha;
}
