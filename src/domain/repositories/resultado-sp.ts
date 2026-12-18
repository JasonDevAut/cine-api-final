/** Resultado de un stored procedure: código 0 = éxito, otro = error de negocio. */
export interface ResultadoSp<T> {
  codigo: number;
  mensaje: string;
  datos: T | null;
}
