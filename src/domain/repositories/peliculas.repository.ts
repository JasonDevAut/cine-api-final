import type { Pelicula } from '../entities/index.js';
import type { Clasificacion } from '../enums/index.js';

export interface DatosPelicula {
  titulo: string;
  sinopsis: string | null;
  duracionMin: number;
  clasificacion: Clasificacion;
  generoId: number;
  posterUrl: string | null;
}

export const PELICULAS_REPOSITORY = Symbol('PELICULAS_REPOSITORY');
export interface PeliculasRepository {
  listarActivas(): Promise<Pelicula[]>;
  /** Incluye películas dadas de baja (el service decide qué mostrar). */
  buscarPorId(id: number): Promise<Pelicula | null>;
  crear(datos: DatosPelicula): Promise<Pelicula>;
  actualizar(id: number, datos: Partial<DatosPelicula>): Promise<Pelicula | null>;
  darDeBaja(id: number): Promise<boolean>;
}
