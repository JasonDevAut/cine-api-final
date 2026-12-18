import {
  ConflictoError,
  ExpiradoError,
  NoEncontradoError,
  NoProcesableError,
  ProhibidoError,
  ValidacionError,
  type DomainError,
} from '../../domain/index.js';

/**
 * Factory Pattern: crea el error de dominio que corresponde al código que
 * devuelven los stored procedures (sp_RegistrarReserva, sp_RegistrarPago).
 */
export class ResultadoSpFactory {
  static crearError(codigo: number, mensaje: string): DomainError | Error {
    switch (codigo) {
      case 400:
        return new ValidacionError(mensaje);
      case 403:
        return new ProhibidoError(mensaje);
      case 404:
        return new NoEncontradoError(mensaje);
      case 409:
        return new ConflictoError(mensaje);
      case 410:
        return new ExpiradoError(mensaje);
      case 422:
        return new NoProcesableError(mensaje);
      default:
        return new Error(`Código inesperado del stored procedure (${codigo}): ${mensaje}`);
    }
  }
}
