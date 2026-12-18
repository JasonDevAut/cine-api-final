import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import {
  BloquearButacasDto,
  LiberarButacasDto,
  type BloqueoRespuestaDto,
  type MapaButacasDto,
} from '../../application/dtos/butacas.dto.js';
import { ButacasService } from '../../application/services/butacas.service.js';
import { ClienteActual } from '../decorators/cliente-actual.decorator.js';
import { Public } from '../decorators/public.decorator.js';
import { IdPipe } from '../pipes/id.pipe.js';

@Controller('funciones/:funcionId/butacas')
export class ButacasController {
  constructor(private readonly butacas: ButacasService) {}

  /** Mapa de butacas: libre / bloqueada / reservada / vendida (público). */
  @Public()
  @Get()
  mapa(@Param('funcionId', IdPipe) funcionId: number): Promise<MapaButacasDto> {
    return this.butacas.mapa(funcionId);
  }

  /** Bloqueo temporal en Redis (todo o nada). */
  @Post('bloquear')
  @HttpCode(HttpStatus.OK)
  bloquear(
    @Param('funcionId', IdPipe) funcionId: number,
    @ClienteActual() clienteId: number,
    @Body() dto: BloquearButacasDto,
  ): Promise<BloqueoRespuestaDto> {
    return this.butacas.bloquear(funcionId, clienteId, dto.butacas);
  }

  /** Libera mis bloqueos (todas mis butacas de la función o las indicadas). */
  @Delete('bloquear')
  liberar(
    @Param('funcionId', IdPipe) funcionId: number,
    @ClienteActual() clienteId: number,
    @Body() dto: LiberarButacasDto,
  ): Promise<{ funcionId: number; liberadas: number[] }> {
    return this.butacas.liberar(funcionId, clienteId, dto?.butacas);
  }
}
