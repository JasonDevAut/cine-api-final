export interface Cliente {
  id: number;
  entraOid: string;
  nombres: string;
  email: string;
  dni: string | null;
  telefono: string | null;
  fechaRegistro: Date;
}

/** Datos del usuario que llegan en el token de Microsoft Entra ID. */
export interface IdentidadExterna {
  oid: string;
  nombres: string;
  email: string;
}
