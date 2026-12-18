import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ActualizarSalaDto, CrearSalaDto } from '../../application/dtos/salas.dto.js';
import { SalasService } from '../../application/services/salas.service.js';
import { Rol, type Sala } from '../../domain/index.js';
import { Roles } from '../decorators/roles.decorator.js';
import { IdPipe } from '../pipes/id.pipe.js';

@Controller('salas')
@Roles(Rol.Admin)
export class SalasController {
  constructor(private readonly salas: SalasService) {}

  @Get()
  listar(): Promise<Sala[]> {
    return this.salas.listar();
  }

  /** Crea la sala y genera sus butacas (filas × columnas). */
  @Post()
  crear(@Body() dto: CrearSalaDto): Promise<Sala> {
    return this.salas.crear(dto);
  }

  @Patch(':id')
  actualizar(@Param('id', IdPipe) id: number, @Body() dto: ActualizarSalaDto): Promise<Sala> {
    return this.salas.actualizar(id, dto);
  }
}
