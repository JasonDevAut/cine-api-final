import { readFileSync } from 'node:fs';
import { Inject, Injectable } from '@nestjs/common';
import {
  ServicioNoDisponibleError,
  type BloqueoButacasPort,
  type ResultadoBloqueo,
} from '../../domain/index.js';
import { REDIS_CLIENT, type RedisCine } from './redis.provider.js';

/** Cliente de Redis con los comandos Lua de bloqueo registrados. */
type RedisConBloqueo = RedisCine & {
  bloquearButacas(...args: (string | number)[]): Promise<(number | string)[]>;
  liberarButacas(...args: (string | number)[]): Promise<string[]>;
};

const leerLua = (archivo: string) =>
  readFileSync(new URL(`./lua/${archivo}`, import.meta.url), 'utf8');

const claveBloqueo = (funcionId: number, butacaId: number) =>
  `lock:funcion:${funcionId}:butaca:${butacaId}`;
const prefijoBloqueo = (funcionId: number) => `lock:funcion:${funcionId}:butaca:`;
const claveCliente = (funcionId: number, clienteId: number) =>
  `locks:funcion:${funcionId}:cliente:${clienteId}`;

/** Bloqueo temporal de butacas con scripts Lua atómicos (bloquear.lua / liberar.lua). */
@Injectable()
export class RedisBloqueoButacasAdapter implements BloqueoButacasPort {
  private readonly redis: RedisConBloqueo;

  constructor(@Inject(REDIS_CLIENT) cliente: RedisCine) {
    // Registra los scripts Lua como comandos del cliente (Redis los ejecuta de forma atómica)
    cliente.defineCommand('bloquearButacas', { lua: leerLua('bloquear.lua') });
    cliente.defineCommand('liberarButacas', { numberOfKeys: 1, lua: leerLua('liberar.lua') });
    this.redis = cliente as RedisConBloqueo;
  }

  async bloquear(
    funcionId: number,
    butacas: number[],
    clienteId: number,
    ttlSegundos: number,
  ): Promise<ResultadoBloqueo> {
    const claves = butacas.map((b) => claveBloqueo(funcionId, b));
    const resultado = await this.ejecutar(() =>
      this.redis.bloquearButacas(
        claves.length + 1,
        ...claves,
        claveCliente(funcionId, clienteId),
        String(clienteId),
        ttlSegundos,
        ...butacas,
      ),
    );

    if (Number(resultado[0]) === 1) {
      return { ok: true, butacas, expiraEn: new Date(Date.now() + ttlSegundos * 1000) };
    }
    return { ok: false, ocupadas: resultado.slice(1).map(Number) };
  }

  async liberar(funcionId: number, clienteId: number, butacas?: number[]): Promise<number[]> {
    const liberadas = await this.ejecutar(() =>
      this.redis.liberarButacas(
        claveCliente(funcionId, clienteId),
        String(clienteId),
        prefijoBloqueo(funcionId),
        ...(butacas ?? []),
      ),
    );
    return liberadas.map(Number).sort((a, b) => a - b);
  }

  async obtenerBloqueos(funcionId: number, butacas: number[]): Promise<Map<number, number>> {
    const bloqueos = new Map<number, number>();
    if (butacas.length === 0) return bloqueos;

    const duenos = await this.ejecutar(() =>
      this.redis.mget(...butacas.map((b) => claveBloqueo(funcionId, b))),
    );
    duenos.forEach((dueno, i) => {
      if (dueno !== null) bloqueos.set(butacas[i], Number(dueno));
    });
    return bloqueos;
  }

  private async ejecutar<T>(operacion: () => Promise<T>): Promise<T> {
    if (this.redis.status !== 'ready') {
      throw new ServicioNoDisponibleError(
        'El servicio de bloqueo de butacas no está disponible. Intente más tarde.',
      );
    }
    try {
      return await operacion();
    } catch (error) {
      throw new ServicioNoDisponibleError(
        'El servicio de bloqueo de butacas no está disponible. Intente más tarde.',
        {
          causa: (error as Error).message,
        },
      );
    }
  }
}
