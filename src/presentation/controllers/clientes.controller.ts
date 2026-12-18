import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ActualizarPerfilDto } from '../../application/dtos/clientes.dto.js';
import { ClientesService } from '../../application/services/clientes.service.js';
import type { Cliente } from '../../domain/index.js';
import { ClienteActual } from '../decorators/cliente-actual.decorator.js';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  @Get('me')
  perfil(@ClienteActual() clienteId: number): Promise<Cliente> {
    return this.clientes.obtenerPerfil(clienteId);
  }

  /** Completar el perfil: DNI y teléfono. */
  @Patch('me')
  actualizar(
    @ClienteActual() clienteId: number,
    @Body() dto: ActualizarPerfilDto,
  ): Promise<Cliente> {
    return this.clientes.actualizarPerfil(clienteId, dto);
  }
}
