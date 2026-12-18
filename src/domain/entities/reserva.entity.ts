import { EstadoReserva, type MetodoPago, type TipoButaca } from '../enums/index.js';

export interface ButacaReservada {
  butacaId: number;
  fila: string;
  numero: number;
  tipo: TipoButaca;
  precio: number;
}

export interface Reserva {
  id: number;
  clienteId: number;
  funcionId: number;
  pelicula: string;
  sede: string;
  sala: string;
  fechaHoraFuncion: Date;
  fechaReserva: Date;
  expiraEn: Date;
  montoTotal: number;
  estado: EstadoReserva;
  codigoQr: string | null;
  butacas: ButacaReservada[];
  pago: { metodo: MetodoPago; monto: number; codigoOperacion: string; fecha: Date } | null;
}

/** Estados en los que la reserva ocupa butacas. */
export const ESTADOS_ACTIVOS: readonly EstadoReserva[] = [
  EstadoReserva.Pendiente,
  EstadoReserva.Pagada,
];

/** `vencida` y `cancelada` son estados finales. */
export function esEstadoFinal(estado: EstadoReserva): boolean {
  return estado === EstadoReserva.Cancelada || estado === EstadoReserva.Vencida;
}

/** Una reserva se puede cancelar si está activa y la función no ha empezado. */
export function puedeCancelarse(estado: EstadoReserva): boolean {
  return ESTADOS_ACTIVOS.includes(estado);
}
