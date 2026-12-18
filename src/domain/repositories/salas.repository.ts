import type { Butaca, Sala } from '../entities/index.js';
import type { TipoButaca, TipoSala } from '../enums/index.js';

export interface DatosNuevaSala {
  sedeId: number;
  nombre: string;
  tipo: TipoSala;
  /** Distribución de butacas a generar. */
  butacas: { fila: string; numero: number; tipo: TipoButaca }[];
}

export const SALAS_REPOSITORY = Symbol('SALAS_REPOSITORY');
export interface SalasRepository {
  listar(): Promise<Sala[]>;
  buscarPorId(id: number): Promise<Sala | null>;
  existeNombreEnSede(sedeId: number, nombre: string, excluirId?: number): Promise<boolean>;
  /** Crea la sala y sus butacas en una sola transacción. */
  crearConButacas(datos: DatosNuevaSala): Promise<Sala>;
  actualizar(id: number, datos: { nombre?: string; tipo?: TipoSala }): Promise<Sala | null>;
  listarButacas(salaId: number): Promise<Butaca[]>;
}
