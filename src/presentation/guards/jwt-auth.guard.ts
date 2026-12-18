import { Injectable, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { ES_PUBLICA } from '../decorators/public.decorator.js';

/**
 * Guard global de autenticación: exige un JWT válido de Microsoft Entra ID
 * salvo en las rutas marcadas con @Public().
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('entra-jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const esPublica = this.reflector.getAllAndOverride<boolean>(ES_PUBLICA, [
      context.getHandler(),
      context.getClass(),
    ]);
    return esPublica ? true : super.canActivate(context);
  }

  override handleRequest<T>(error: unknown, usuario: T, info: unknown): T {
    if (error) throw error instanceof Error ? error : new UnauthorizedException();
    if (!usuario) throw new UnauthorizedException(mensajeToken(info));
    return usuario;
  }
}

function mensajeToken(info: unknown): string {
  const nombre = info instanceof Error ? info.name : undefined;
  const mensaje = info instanceof Error ? info.message : undefined;
  if (nombre === 'TokenExpiredError')
    return 'El token expiró. Vuelva a iniciar sesión (npm run login).';
  if (mensaje === 'No auth token')
    return 'Falta el token. Envíe la cabecera Authorization: Bearer <token>.';
  if (mensaje?.includes('audience')) return 'El token no es para esta API (audiencia inválida).';
  if (mensaje?.includes('issuer'))
    return 'El token no fue emitido por el tenant configurado (emisor inválido).';
  return 'Token inválido.';
}
