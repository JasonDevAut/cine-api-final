import { SetMetadata } from '@nestjs/common';
import type { Rol } from '../../domain/index.js';

export const ROLES_REQUERIDOS = 'rolesRequeridos';

/** Roles de Entra ID que puede tener el usuario para usar la ruta. */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_REQUERIDOS, roles);
