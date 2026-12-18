import type { Clasificacion } from '../enums/index.js';

export interface Pelicula {
  id: number;
  titulo: string;
  sinopsis: string | null;
  duracionMin: number;
  clasificacion: Clasificacion;
  generoId: number;
  genero: string;
  posterUrl: string | null;
  activo: boolean;
}
