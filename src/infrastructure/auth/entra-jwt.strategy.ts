import { Inject, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import jwksRsa from 'jwks-rsa';
import passportJwt from 'passport-jwt';
import type { UsuarioAutenticado } from '../../application/dtos/usuario-autenticado.js';
import { ClientesService } from '../../application/services/clientes.service.js';
import { Rol } from '../../domain/index.js';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';

const { ExtractJwt, Strategy } = passportJwt;

/** Claims relevantes de un access token v2 de Microsoft Entra ID. */
interface ClaimsEntra {
  oid: string;
  name?: string;
  preferred_username?: string;
  email?: string;
  upn?: string;
  roles?: string[];
}

const ROLES_VALIDOS = new Set<string>(Object.values(Rol));

/**
 * Valida los JWT emitidos por Microsoft Entra ID:
 * - firma RS256 con las claves públicas del tenant (JWKS, en caché),
 * - emisor v2 del tenant, audiencia = client ID de "api-cine" y vigencia.
 * Después da de alta (o recupera) el cliente local a partir del claim "oid".
 */
@Injectable()
export class EntraJwtStrategy extends PassportStrategy(Strategy, 'entra-jwt') {
  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    private readonly clientes: ClientesService,
  ) {
    const { tenantId, clientId } = config.entra;
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['RS256'],
      issuer: `https://login.microsoftonline.com/${tenantId}/v2.0`,
      audience: [clientId, `api://${clientId}`],
      secretOrKeyProvider: jwksRsa.passportJwtSecret({
        jwksUri: `https://login.microsoftonline.com/${tenantId}/discovery/v2.0/keys`,
        cache: true,
        cacheMaxEntries: 5,
        cacheMaxAge: 10 * 60 * 1000,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
      }),
    });
  }

  async validate(claims: ClaimsEntra): Promise<UsuarioAutenticado> {
    const roles = (claims.roles ?? []).filter((r): r is Rol => ROLES_VALIDOS.has(r));
    const email =
      claims.preferred_username ?? claims.email ?? claims.upn ?? `${claims.oid}@sin-email.local`;
    const nombre = claims.name ?? email;

    // Sin roles de la aplicación no se crea cliente: RolesGuard responderá 403
    if (roles.length === 0) return { oid: claims.oid, nombre, email, roles, clienteId: null };

    const cliente = await this.clientes.obtenerOCrear({ oid: claims.oid, nombres: nombre, email });
    return { oid: claims.oid, nombre, email, roles, clienteId: cliente.id };
  }
}
