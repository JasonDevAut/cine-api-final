/** Parámetros de negocio que usan los services (vienen de la configuración). */
export interface ParametrosAplicacion {
  /** Duración del bloqueo temporal de butacas en Redis. */
  seatLockTtlSeconds: number;
  /** Minutos que tiene el cliente para pagar una reserva pendiente. */
  reservaVencimientoMinutos: number;
  /** TTL de los catálogos (películas, géneros, sedes, salas, butacas). */
  catalogoCacheTtlSeconds: number;
}

export const PARAMETROS_APLICACION = Symbol('PARAMETROS_APLICACION');
