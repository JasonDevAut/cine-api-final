import { Inject, Injectable } from '@nestjs/common';
import {
  CACHE_PORT,
  ConflictoError,
  NoEncontradoError,
  SALAS_REPOSITORY,
  TipoButaca,
  ValidacionError,
  type Butaca,
  type CachePort,
  type Sala,
  type SalasRepository,
} from '../../domain/index.js';
import { obtenerOCargar } from '../cache/cache-aside.js';
import { ClavesCache } from '../cache/claves-cache.js';
import type { ActualizarSalaDto, CrearSalaDto } from '../dtos/salas.dto.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';
import { SedesService } from './sedes.service.js';

@Injectable()
export class SalasService {
  constructor(
    @Inject(SALAS_REPOSITORY) private readonly salas: SalasRepository,
    private readonly sedes: SedesService,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  listar(): Promise<Sala[]> {
    return obtenerOCargar(this.cache, ClavesCache.salas(), this.ttl, () => this.salas.listar());
  }

  async obtener(id: number): Promise<Sala> {
    const sala =
      (await this.listar()).find((s) => s.id === id) ?? (await this.salas.buscarPorId(id));
    if (!sala) throw new NoEncontradoError(`La sala ${id} no existe.`);
    return sala;
  }

  /** Distribución de butacas de la sala (desde Redis; base del mapa de butacas). */
  async obtenerButacas(salaId: number): Promise<Butaca[]> {
    const butacas = await obtenerOCargar(
      this.cache,
      ClavesCache.butacasSala(salaId),
      this.ttl,
      () => this.salas.listarButacas(salaId),
    );
    if (butacas.length === 0) await this.obtener(salaId); // 404 si la sala no existe
    return butacas;
  }

  async crear(dto: CrearSalaDto): Promise<Sala> {
    if (!(await this.sedes.existe(dto.sedeId)))
      throw new NoEncontradoError(`La sede ${dto.sedeId} no existe.`);
    if (await this.salas.existeNombreEnSede(dto.sedeId, dto.nombre)) {
      throw new ConflictoError(`Ya existe una sala "${dto.nombre}" en esa sede.`);
    }

    const filas = Array.from({ length: dto.filas }, (_, i) => String.fromCharCode(65 + i));
    const preferenciales = new Set(
      dto.filasPreferenciales ?? (dto.filas >= 4 ? filas.slice(-2) : []),
    );
    const fuera = [...preferenciales].filter((f) => !filas.includes(f));
    if (fuera.length > 0)
      throw new ValidacionError(`Filas preferenciales fuera de la sala: ${fuera.join(', ')}.`);

    const butacas = filas.flatMap((fila, i) =>
      Array.from({ length: dto.columnas }, (_, j) => ({
        fila,
        numero: j + 1,
        tipo: preferenciales.has(fila)
          ? TipoButaca.Preferencial
          : i === 0 && j < 2
            ? TipoButaca.Discapacidad
            : TipoButaca.Normal,
      })),
    );

    const sala = await this.salas.crearConButacas({
      sedeId: dto.sedeId,
      nombre: dto.nombre,
      tipo: dto.tipo,
      butacas,
    });
    await this.cache.eliminar(ClavesCache.salas(), ClavesCache.butacasSala(sala.id));
    return sala;
  }

  async actualizar(id: number, dto: ActualizarSalaDto): Promise<Sala> {
    if (dto.nombre === undefined && dto.tipo === undefined) {
      throw new ValidacionError('No se envió ningún campo para actualizar.');
    }
    const actual = await this.salas.buscarPorId(id);
    if (!actual) throw new NoEncontradoError(`La sala ${id} no existe.`);
    if (
      dto.nombre !== undefined &&
      (await this.salas.existeNombreEnSede(actual.sedeId, dto.nombre, id))
    ) {
      throw new ConflictoError(`Ya existe una sala "${dto.nombre}" en esa sede.`);
    }

    const sala = (await this.salas.actualizar(id, dto))!;
    await this.cache.eliminar(ClavesCache.salas(), ClavesCache.butacasSala(id));
    await this.cache.eliminarPorPrefijo(ClavesCache.prefijoCartelera);
    return sala;
  }

  private get ttl(): number {
    return this.parametros.catalogoCacheTtlSeconds;
  }
}
