import { ConflictoError, DomainError } from '../../domain/index.js';

/** Números de error de SQL Server que se traducen a errores de dominio. */
const DUPLICADO = new Set([2601, 2627]);
const REFERENCIA = 547;

/**
 * Ejecuta una escritura y traduce las violaciones de restricciones a errores de
 * dominio (409), para que nunca lleguen como 500 al cliente.
 */
export async function traducirErroresSql<T>(
  operacion: () => Promise<T>,
  contexto: string,
): Promise<T> {
  try {
    return await operacion();
  } catch (error) {
    if (error instanceof DomainError) throw error;
    const numero = (error as { number?: number }).number;
    if (numero !== undefined && DUPLICADO.has(numero)) {
      throw new ConflictoError(`${contexto}: ya existe un registro con esos datos.`);
    }
    if (numero === REFERENCIA) {
      throw new ConflictoError(`${contexto}: el registro está relacionado con otros datos.`);
    }
    throw error;
  }
}
