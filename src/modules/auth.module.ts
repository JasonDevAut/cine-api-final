import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PassportModule } from '@nestjs/passport';
import { EntraJwtStrategy } from '../infrastructure/auth/entra-jwt.strategy.js';
import { JwtAuthGuard } from '../presentation/guards/jwt-auth.guard.js';
import { RolesGuard } from '../presentation/guards/roles.guard.js';
import { ClientesModule } from './clientes.module.js';

/** Autenticación con Microsoft Entra ID: guards globales (primero JWT, luego roles). */
@Module({
  imports: [PassportModule, ClientesModule],
  providers: [
    EntraJwtStrategy,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
