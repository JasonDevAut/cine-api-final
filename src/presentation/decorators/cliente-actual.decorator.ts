import { createParamDecorator, ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../../application/dtos/usuario-autenticado.js';

/** Inyecta el usuario autenticado (lo deja la estrategia JWT en request.user). */
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioAutenticado => {
    return ctx.switchToHttp().getRequest<Request>().user as UsuarioAutenticado;
  },
);

/** Inyecta el id del cliente local del usuario autenticado. */
export const ClienteActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): number => {
    const usuario = ctx.switchToHttp().getRequest<Request>().user as UsuarioAutenticado | undefined;
    if (!usuario?.clienteId)
      throw new ForbiddenException('El usuario no tiene un cliente asociado.');
    return usuario.clienteId;
  },
);
