import { Controller, Get } from '@nestjs/common';
import { SedesService } from '../../application/services/sedes.service.js';
import type { Sede } from '../../domain/index.js';
import { Public } from '../decorators/public.decorator.js';

@Controller('sedes')
export class SedesController {
  constructor(private readonly sedes: SedesService) {}

  @Public()
  @Get()
  listar(): Promise<Sede[]> {
    return this.sedes.listar();
  }
}
