import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ActualizarFuncionDto,
  CrearFuncionDto,
  FiltroFuncionesDto,
} from '../../application/dtos/funciones.dto.js';
import { FuncionesService } from '../../application/services/funciones.service.js';
import { Rol, type Funcion } from '../../domain/index.js';
import { Public } from '../decorators/public.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { IdPipe } from '../pipes/id.pipe.js';

@Controller('funciones')
export class FuncionesController {
  constructor(private readonly funciones: FuncionesService) {}

  /** Funciones próximas: ?peliculaId=&sedeId=&fecha=YYYY-MM-DD (pública). */
  @Public()
  @Get()
  listar(@Query() filtro: FiltroFuncionesDto): Promise<Funcion[]> {
    return this.funciones.listar(filtro);
  }

  @Public()
  @Get(':id')
  obtener(@Param('id', IdPipe) id: number): Promise<Funcion> {
    return this.funciones.obtener(id);
  }

  @Roles(Rol.Admin)
  @Post()
  crear(@Body() dto: CrearFuncionDto): Promise<Funcion> {
    return this.funciones.crear(dto);
  }

  @Roles(Rol.Admin)
  @Patch(':id')
  actualizar(@Param('id', IdPipe) id: number, @Body() dto: ActualizarFuncionDto): Promise<Funcion> {
    return this.funciones.actualizar(id, dto);
  }

  @Roles(Rol.Admin)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  eliminar(@Param('id', IdPipe) id: number): Promise<void> {
    return this.funciones.eliminar(id);
  }
}
