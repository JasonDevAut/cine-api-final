import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CrearReservaDto, type ReservaCreadaDto } from '../../application/dtos/reservas.dto.js';
import type { UsuarioAutenticado } from '../../application/dtos/usuario-autenticado.js';
import { ReservasService } from '../../application/services/reservas.service.js';
import type { Reserva } from '../../domain/index.js';
import { ClienteActual, UsuarioActual } from '../decorators/cliente-actual.decorator.js';
import { IdPipe } from '../pipes/id.pipe.js';

@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  /** Registra una reserva pendiente (sp_RegistrarReserva). */
  @Post()
  registrar(
    @ClienteActual() clienteId: number,
    @Body() dto: CrearReservaDto,
  ): Promise<ReservaCreadaDto> {
    return this.reservas.registrar(clienteId, dto);
  }

  @Get('mis-reservas')
  misReservas(@ClienteActual() clienteId: number): Promise<Reserva[]> {
    return this.reservas.misReservas(clienteId);
  }

  @Get(':id')
  detalle(
    @Param('id', IdPipe) id: number,
    @UsuarioActual() usuario: UsuarioAutenticado,
  ): Promise<Reserva> {
    return this.reservas.detalle(id, usuario);
  }

  @Patch(':id/cancelar')
  cancelar(@Param('id', IdPipe) id: number, @ClienteActual() clienteId: number): Promise<Reserva> {
    return this.reservas.cancelar(id, clienteId);
  }
}
