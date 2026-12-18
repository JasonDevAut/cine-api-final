import type { TipoButaca, TipoSala } from '../enums/index.js';

export interface Sala {
  id: number;
  sedeId: number;
  sede: string;
  nombre: string;
  tipo: TipoSala;
  capacidad: number;
}

export interface Butaca {
  id: number;
  fila: string;
  numero: number;
  tipo: TipoButaca;
}
