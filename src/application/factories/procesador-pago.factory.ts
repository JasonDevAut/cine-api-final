import { Inject, Injectable } from '@nestjs/common';
import {
  PROCESADORES_PAGO,
  ValidacionError,
  type MetodoPago,
  type ProcesadorPago,
} from '../../domain/index.js';

/**
 * Factory Pattern: devuelve el procesador (simulado) que corresponde al método
 * de pago. Agregar un método nuevo = registrar otro procesador, sin tocar el service.
 */
@Injectable()
export class ProcesadorPagoFactory {
  private readonly procesadores: Map<MetodoPago, ProcesadorPago>;

  constructor(@Inject(PROCESADORES_PAGO) procesadores: ProcesadorPago[]) {
    this.procesadores = new Map(procesadores.map((p) => [p.metodo, p]));
  }

  crear(metodo: MetodoPago): ProcesadorPago {
    const procesador = this.procesadores.get(metodo);
    if (!procesador) throw new ValidacionError(`Método de pago no soportado: ${metodo}.`);
    return procesador;
  }
}
