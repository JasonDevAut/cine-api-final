import type { Rol } from '../../domain/index.js';

/** Usuario autenticado con un token de Microsoft Entra ID (request.user). */
export interface UsuarioAutenticado {
  oid: string;
  nombre: string;
  email: string;
  roles: Rol[];
  /** Cliente local asociado; null si el token no trae roles de la aplicación. */
  clienteId: number | null;
}
