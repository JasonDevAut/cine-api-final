import { Inject, Injectable } from '@nestjs/common';
import {
  BLOQUEO_BUTACAS_PORT,
  CACHE_PORT,
  ConflictoError,
  EstadoButaca,
  FUNCIONES_REPOSITORY,
  funcionIniciada,
  NoEncontradoError,
  NoProcesableError,
  RECARGO_PREFERENCIAL,
  ServicioNoDisponibleError,
  TipoButaca,
  type BloqueoButacasPort,
  type ButacaOcupada,
  type CachePort,
  type Funcion,
  type FuncionesRepository,
} from '../../domain/index.js';
import { obtenerOCargar } from '../cache/cache-aside.js';
import { ClavesCache, TtlCache } from '../cache/claves-cache.js';
import type { BloqueoRespuestaDto, ButacaMapaDto, MapaButacasDto } from '../dtos/butacas.dto.js';
import { PARAMETROS_APLICACION, type ParametrosAplicacion } from '../parametros.js';
import { SalasService } from './salas.service.js';

@Injectable()
export class ButacasService {
  constructor(
    @Inject(FUNCIONES_REPOSITORY) private readonly funciones: FuncionesRepository,
    private readonly salas: SalasService,
    @Inject(BLOQUEO_BUTACAS_PORT) private readonly bloqueos: BloqueoButacasPort,
    @Inject(CACHE_PORT) private readonly cache: CachePort,
    @Inject(PARAMETROS_APLICACION) private readonly parametros: ParametrosAplicacion,
  ) {}

  /**
   * Bloqueo temporal (todo o nada) de butacas mientras el cliente elige.
   * 404 butaca de otra sala · 409 ocupada o bloqueada por otro · 422 función iniciada · 503 Redis caído.
   */
  async bloquear(
    funcionId: number,
    clienteId: number,
    butacas: number[],
  ): Promise<BloqueoRespuestaDto> {
    const funcion = await this.obtenerFuncionVigente(funcionId);
    await this.validarButacasDeLaSala(funcion, butacas);

    // Respuesta temprana si alguna ya está reservada o vendida en la BD
    const ocupadasBd = new Set((await this.ocupadas(funcionId)).map((o) => o.butacaId));
    const yaOcupadas = butacas.filter((b) => ocupadasBd.has(b));
    if (yaOcupadas.length > 0) {
      throw new ConflictoError(`Butacas ya reservadas o vendidas: ${yaOcupadas.join(', ')}.`, {
        butacas: yaOcupadas,
      });
    }

    const ttl = this.parametros.seatLockTtlSeconds;
    const resultado = await this.bloqueos.bloquear(funcionId, butacas, clienteId, ttl);
    if (!resultado.ok) {
      throw new ConflictoError(
        `Butacas bloqueadas por otro cliente: ${resultado.ocupadas.join(', ')}.`,
        {
          butacas: resultado.ocupadas,
        },
      );
    }

    return {
      funcionId,
      butacas: resultado.butacas,
      expiraEn: resultado.expiraEn,
      ttlSegundos: ttl,
    };
  }

  /** Libera solo los bloqueos del propio cliente. */
  async liberar(
    funcionId: number,
    clienteId: number,
    butacas?: number[],
  ): Promise<{ funcionId: number; liberadas: number[] }> {
    await this.obtenerFuncion(funcionId);
    const liberadas = await this.bloqueos.liberar(funcionId, clienteId, butacas);
    return { funcionId, liberadas };
  }

  /**
   * Mapa de butacas de una función: distribución de la sala (catálogo en Redis)
   * + ocupadas en la BD (caché 60 s) + bloqueos leídos de Redis en este momento.
   */
  async mapa(funcionId: number): Promise<MapaButacasDto> {
    const funcion = await this.obtenerFuncion(funcionId);
    const [distribucion, ocupadas] = await Promise.all([
      this.salas.obtenerButacas(funcion.salaId),
      this.ocupadas(funcionId),
    ]);

    let bloqueosDisponibles = true;
    let bloqueadas = new Map<number, number>();
    try {
      bloqueadas = await this.bloqueos.obtenerBloqueos(
        funcionId,
        distribucion.map((b) => b.id),
      );
    } catch (error) {
      if (!(error instanceof ServicioNoDisponibleError)) throw error;
      bloqueosDisponibles = false; // Redis caído: se responde con los datos de SQL Server
    }

    const estadoBd = new Map(ocupadas.map((o) => [o.butacaId, o.estado]));
    const resumen: Record<EstadoButaca, number> = {
      libre: 0,
      bloqueada: 0,
      reservada: 0,
      vendida: 0,
    };

    const butacas: ButacaMapaDto[] = distribucion.map((b) => {
      const estado: EstadoButaca =
        estadoBd.get(b.id) ?? (bloqueadas.has(b.id) ? EstadoButaca.Bloqueada : EstadoButaca.Libre);
      resumen[estado]++;
      const precio =
        b.tipo === TipoButaca.Preferencial
          ? Math.round(funcion.precioBase * (1 + RECARGO_PREFERENCIAL) * 100) / 100
          : funcion.precioBase;
      return { id: b.id, fila: b.fila, numero: b.numero, tipo: b.tipo, precio, estado };
    });

    return {
      funcionId,
      pelicula: funcion.pelicula,
      sala: funcion.sala,
      sede: funcion.sede,
      fechaHoraInicio: funcion.fechaHoraInicio,
      resumen,
      bloqueosDisponibles,
      butacas,
    };
  }

  /** Invalida la caché de butacas ocupadas (al reservar, pagar, cancelar o vencer). */
  async invalidarOcupadas(...funcionIds: number[]): Promise<void> {
    if (funcionIds.length > 0)
      await this.cache.eliminar(...funcionIds.map((id) => ClavesCache.ocupadas(id)));
  }

  private ocupadas(funcionId: number): Promise<ButacaOcupada[]> {
    return obtenerOCargar(
      this.cache,
      ClavesCache.ocupadas(funcionId),
      TtlCache.ocupadasSegundos,
      () => this.funciones.listarOcupadas(funcionId),
    );
  }

  private async obtenerFuncion(funcionId: number): Promise<Funcion> {
    const funcion = await this.funciones.buscarPorId(funcionId);
    if (!funcion) throw new NoEncontradoError(`La función ${funcionId} no existe.`);
    return funcion;
  }

  private async obtenerFuncionVigente(funcionId: number): Promise<Funcion> {
    const funcion = await this.obtenerFuncion(funcionId);
    if (funcionIniciada(funcion)) throw new NoProcesableError('La función ya empezó.');
    return funcion;
  }

  private async validarButacasDeLaSala(funcion: Funcion, butacas: number[]): Promise<void> {
    const deLaSala = new Set((await this.salas.obtenerButacas(funcion.salaId)).map((b) => b.id));
    const invalidas = butacas.filter((b) => !deLaSala.has(b));
    if (invalidas.length > 0) {
      throw new NoEncontradoError(`Butacas inexistentes o de otra sala: ${invalidas.join(', ')}.`, {
        butacas: invalidas,
      });
    }
  }
}
