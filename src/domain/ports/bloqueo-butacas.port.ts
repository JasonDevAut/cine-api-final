export type ResultadoBloqueo =
  { ok: true; butacas: number[]; expiraEn: Date } | { ok: false; ocupadas: number[] };

/**
 * Bloqueo temporal de butacas mientras el cliente elige.
 * Las operaciones son atómicas: se bloquean todas las butacas o ninguna, y
 * solo el dueño de un bloqueo puede liberarlo.
 * Si el almacenamiento no está disponible lanzan ServicioNoDisponibleError.
 */
export const BLOQUEO_BUTACAS_PORT = Symbol('BLOQUEO_BUTACAS_PORT');
export interface BloqueoButacasPort {
  bloquear(
    funcionId: number,
    butacas: number[],
    clienteId: number,
    ttlSegundos: number,
  ): Promise<ResultadoBloqueo>;
  /** Libera las butacas indicadas (o todas las del cliente). Devuelve las liberadas. */
  liberar(funcionId: number, clienteId: number, butacas?: number[]): Promise<number[]>;
  /** Dueño (clienteId) de cada butaca bloqueada. Las libres no aparecen. */
  obtenerBloqueos(funcionId: number, butacas: number[]): Promise<Map<number, number>>;
}
