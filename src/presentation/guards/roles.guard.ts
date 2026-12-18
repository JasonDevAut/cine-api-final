import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../../application/dtos/usuario-autenticado.js';
import { Rol } from '../../domain/index.js';
import { ES_PUBLICA } from '../decorators/public.decorator.js';
import { ROLES_REQUERIDOS } from '../decorators/roles.decorator.js';

/**
 * Guard global de autorización por roles (claim "roles" de Entra ID).
 * Si la ruta no declara @Roles(), basta con ser Cliente o Admin.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const objetivos = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(ES_PUBLICA, objetivos)) return true;

    const requeridos = this.reflector.getAllAndOverride<Rol[]>(ROLES_REQUERIDOS, objetivos) ?? [
      Rol.Cliente,
      Rol.Admin,
    ];
    const usuario = context.switchToHttp().getRequest<Request>().user as
      UsuarioAutenticado | undefined;

    if (!usuario?.roles.some((rol) => requeridos.includes(rol))) {
      throw new ForbiddenException(`Necesita uno de estos roles: ${requeridos.join(', ')}.`);
    }
    return true;
  }
}
