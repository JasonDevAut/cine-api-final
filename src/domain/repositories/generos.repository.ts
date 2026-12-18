import type { Genero } from '../entities/index.js';

export const GENEROS_REPOSITORY = Symbol('GENEROS_REPOSITORY');
export interface GenerosRepository {
  listar(): Promise<Genero[]>;
  existe(id: number): Promise<boolean>;
}
