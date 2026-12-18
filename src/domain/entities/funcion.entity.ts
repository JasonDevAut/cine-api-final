import type { Clasificacion, Idioma, TipoSala } from '../enums/index.js';

export interface Funcion {
  id: number;
  peliculaId: number;
  pelicula: string;
  duracionMin: number;
  clasificacion: Clasificacion;
  salaId: number;
  sala: string;
  tipoSala: TipoSala;
  sedeId: number;
  sede: string;
  fechaHoraInicio: Date;
  fechaHoraFin: Date;
  idioma: Idioma;
  precioBase: number;
}

/** La función ya empezó (o empieza en este instante). */
export function funcionIniciada(
  funcion: Pick<Funcion, 'fechaHoraInicio'>,
  ahora = new Date(),
): boolean {
  return funcion.fechaHoraInicio.getTime() <= ahora.getTime();
}

/** Máximo de butacas por reserva (igual que sp_RegistrarReserva). */
export const MAX_BUTACAS_POR_RESERVA = 10;

/** Recargo de las butacas preferenciales (igual que sp_RegistrarReserva: +20 %). */
export const RECARGO_PREFERENCIAL = 0.2;
