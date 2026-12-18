import type { Sede } from '../entities/index.js';

export const SEDES_REPOSITORY = Symbol('SEDES_REPOSITORY');
export interface SedesRepository {
  listar(): Promise<Sede[]>;
  existe(id: number): Promise<boolean>;
}
