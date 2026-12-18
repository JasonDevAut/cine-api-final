import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { PagarReservaDto, type PagoRespuestaDto } from '../../application/dtos/pagos.dto.js';
import { PagosService } from '../../application/services/pagos.service.js';
import { ClienteActual } from '../decorators/cliente-actual.decorator.js';
import { IdPipe } from '../pipes/id.pipe.js';

@Controller('reservas')
export class PagosController {
  constructor(private readonly pagos: PagosService) {}

  /** Pago simulado antes del vencimiento (sp_RegistrarPago). */
  @Post(':id/pagar')
  @HttpCode(HttpStatus.OK)
  pagar(
    @Param('id', IdPipe) id: number,
    @ClienteActual() clienteId: number,
    @Body() dto: PagarReservaDto,
  ): Promise<PagoRespuestaDto> {
    return this.pagos.pagar(id, clienteId, dto.metodo);
  }
}
