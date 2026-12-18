import { Controller, Get } from '@nestjs/common';
import { GenerosService } from '../../application/services/generos.service.js';
import type { Genero } from '../../domain/index.js';
import { Public } from '../decorators/public.decorator.js';

@Controller('generos')
export class GenerosController {
  constructor(private readonly generos: GenerosService) {}

  @Public()
  @Get()
  listar(): Promise<Genero[]> {
    return this.generos.listar();
  }
}
