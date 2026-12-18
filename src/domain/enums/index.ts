/** Enumeraciones del dominio (objetos constantes + tipos derivados). */

export const EstadoReserva = {
  Pendiente: 'pendiente',
  Pagada: 'pagada',
  Cancelada: 'cancelada',
  Vencida: 'vencida',
} as const;
export type EstadoReserva = (typeof EstadoReserva)[keyof typeof EstadoReserva];

export const MetodoPago = {
  Tarjeta: 'tarjeta',
  Yape: 'yape',
  Plin: 'plin',
} as const;
export type MetodoPago = (typeof MetodoPago)[keyof typeof MetodoPago];

export const TipoButaca = {
  Normal: 'normal',
  Preferencial: 'preferencial',
  Discapacidad: 'discapacidad',
} as const;
export type TipoButaca = (typeof TipoButaca)[keyof typeof TipoButaca];

/** Estado de una butaca en el mapa de una función. */
export const EstadoButaca = {
  Libre: 'libre',
  Bloqueada: 'bloqueada',
  Reservada: 'reservada',
  Vendida: 'vendida',
} as const;
export type EstadoButaca = (typeof EstadoButaca)[keyof typeof EstadoButaca];

export const Clasificacion = {
  Apt: 'APT',
  Mayores14: '+14',
  Mayores18: '+18',
} as const;
export type Clasificacion = (typeof Clasificacion)[keyof typeof Clasificacion];

export const TipoSala = {
  DosD: '2D',
  TresD: '3D',
  Imax: 'IMAX',
} as const;
export type TipoSala = (typeof TipoSala)[keyof typeof TipoSala];

export const Idioma = {
  Doblada: 'doblada',
  Subtitulada: 'subtitulada',
} as const;
export type Idioma = (typeof Idioma)[keyof typeof Idioma];

/** Roles de aplicación definidos en el registro "api-cine" de Microsoft Entra ID. */
export const Rol = {
  Admin: 'Admin',
  Cliente: 'Cliente',
} as const;
export type Rol = (typeof Rol)[keyof typeof Rol];
