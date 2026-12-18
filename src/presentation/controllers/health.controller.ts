import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { HealthService, type EstadoSalud } from '../../application/services/health.service.js';
import { Public } from '../decorators/public.decorator.js';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** Estado de la API, SQL Server y Redis (200 si todo responde, 503 si no). */
  @Public()
  @Get()
  async verificar(@Res({ passthrough: true }) res: Response): Promise<EstadoSalud> {
    const estado = await this.health.verificar();
    if (estado.status !== 'ok') res.status(HttpStatus.SERVICE_UNAVAILABLE);
    return estado;
  }
}
