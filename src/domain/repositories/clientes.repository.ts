import type { Cliente, IdentidadExterna } from '../entities/index.js';

export const CLIENTES_REPOSITORY = Symbol('CLIENTES_REPOSITORY');
export interface ClientesRepository {
  buscarPorOid(oid: string): Promise<Cliente | null>;
  buscarPorId(id: number): Promise<Cliente | null>;
  /** Crea el cliente; si ya existe (carrera entre dos peticiones) devuelve el existente. */
  crear(identidad: IdentidadExterna): Promise<Cliente>;
  actualizarPerfil(id: number, datos: { dni?: string; telefono?: string }): Promise<Cliente | null>;
  existeDni(dni: string, excluirId: number): Promise<boolean>;
}
