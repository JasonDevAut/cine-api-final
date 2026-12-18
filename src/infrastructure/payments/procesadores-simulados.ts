import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  MetodoPago,
  type ProcesadorPago,
  type ResultadoProcesamiento,
} from '../../domain/index.js';

/**
 * Procesadores de pago SIMULADOS (el proyecto no integra una pasarela real).
 * Aprueban siempre y generan un código de operación con el prefijo del método.
 */
abstract class ProcesadorSimulado implements ProcesadorPago {
  abstract readonly metodo: MetodoPago;
  protected abstract readonly prefijo: string;
  protected abstract readonly canal: string;

  async procesar(params: { reservaId: number; monto: number }): Promise<ResultadoProcesamiento> {
    const codigoOperacion = `${this.prefijo}-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    return {
      aprobado: true,
      codigoOperacion,
      mensaje: `Pago simulado de S/ ${params.monto.toFixed(2)} aprobado por ${this.canal} (reserva ${params.reservaId}).`,
    };
  }
}

@Injectable()
export class ProcesadorTarjetaSimulado extends ProcesadorSimulado {
  readonly metodo = MetodoPago.Tarjeta;
  protected readonly prefijo = 'TARJ';
  protected readonly canal = 'la pasarela de tarjetas';
}

@Injectable()
export class ProcesadorYapeSimulado extends ProcesadorSimulado {
  readonly metodo = MetodoPago.Yape;
  protected readonly prefijo = 'YAPE';
  protected readonly canal = 'Yape';
}

@Injectable()
export class ProcesadorPlinSimulado extends ProcesadorSimulado {
  readonly metodo = MetodoPago.Plin;
  protected readonly prefijo = 'PLIN';
  protected readonly canal = 'Plin';
}
