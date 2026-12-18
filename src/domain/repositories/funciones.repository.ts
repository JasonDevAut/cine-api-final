import type { Funcion } from '../entities/index.js';
import type { Idioma } from '../enums/index.js';

export interface FiltroFunciones {
  peliculaId?: number;
  sedeId?: number;
  /** Día en formato YYYY-MM-DD (hora local). */
  fecha?: string;
}

export interface DatosFuncion {
  peliculaId: number;
  salaId: number;
  fechaHoraInicio: Date;
  idioma: Idioma;
  precioBase: number;
}

/** Butaca con detalle activo en la BD para una función. */
export interface ButacaOcupada {
  butacaId: number;
  estado: 'reservada' | 'vendida';
}

export const FUNCIONES_REPOSITORY = Symbol('FUNCIONES_REPOSITORY');
export interface FuncionesRepository {
  /** Funciones que aún no empiezan, ordenadas por fecha. */
  listarProximas(filtro: FiltroFunciones): Promise<Funcion[]>;
  buscarPorId(id: number): Promise<Funcion | null>;
  crear(datos: DatosFuncion): Promise<Funcion>;
  actualizar(id: number, datos: Partial<DatosFuncion>): Promise<Funcion | null>;
  eliminar(id: number): Promise<boolean>;
  /** ¿Hay otra función en la sala que se cruce con [inicio, fin)? */
  existeSolapamiento(salaId: number, inicio: Date, fin: Date, excluirId?: number): Promise<boolean>;
  tieneReservasActivas(id: number): Promise<boolean>;
  /** Butacas ocupadas por reservas pendientes vigentes o pagadas. */
  listarOcupadas(funcionId: number): Promise<ButacaOcupada[]>;
}
