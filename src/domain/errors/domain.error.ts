/**
 * Errores del dominio. No conocen HTTP: la capa de presentación los traduce
 * a códigos de estado (DomainExceptionFilter).
 */
export type TipoErrorDominio =
  | 'VALIDACION'
  | 'PROHIBIDO'
  | 'NO_ENCONTRADO'
  | 'CONFLICTO'
  | 'EXPIRADO'
  | 'NO_PROCESABLE'
  | 'NO_DISPONIBLE';

export abstract class DomainError extends Error {
  abstract readonly tipo: TipoErrorDominio;

  constructor(
    message: string,
    readonly detalles?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/** Datos inválidos según las reglas de negocio (400). */
export class ValidacionError extends DomainError {
  readonly tipo = 'VALIDACION' as const;
}

/** El usuario no puede operar sobre el recurso (403). */
export class ProhibidoError extends DomainError {
  readonly tipo = 'PROHIBIDO' as const;
}

/** El recurso no existe (404). */
export class NoEncontradoError extends DomainError {
  readonly tipo = 'NO_ENCONTRADO' as const;
}

/** El estado actual impide la operación: butaca ocupada, reserva no pendiente… (409). */
export class ConflictoError extends DomainError {
  readonly tipo = 'CONFLICTO' as const;
}

/** El recurso venció: reserva pendiente que pasó su fecha de expiración (410). */
export class ExpiradoError extends DomainError {
  readonly tipo = 'EXPIRADO' as const;
}

/** La operación es válida pero no aplica en este momento: la función ya empezó (422). */
export class NoProcesableError extends DomainError {
  readonly tipo = 'NO_PROCESABLE' as const;
}

/** Una dependencia necesaria no está disponible, p. ej. Redis (503). */
export class ServicioNoDisponibleError extends DomainError {
  readonly tipo = 'NO_DISPONIBLE' as const;
}
