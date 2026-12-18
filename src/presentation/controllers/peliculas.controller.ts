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
} from '@nestjs/common';
import { ActualizarPeliculaDto, CrearPeliculaDto } from '../../application/dtos/peliculas.dto.js';
import { PeliculasService } from '../../application/services/peliculas.service.js';
import { Rol, type Pelicula } from '../../domain/index.js';
import { Public } from '../decorators/public.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { IdPipe } from '../pipes/id.pipe.js';

@Controller('peliculas')
export class PeliculasController {
  constructor(private readonly peliculas: PeliculasService) {}

  /** Cartelera (pública). */
  @Public()
  @Get()
  listar(): Promise<Pelicula[]> {
    return this.peliculas.listar();
  }

  @Public()
  @Get(':id')
  obtener(@Param('id', IdPipe) id: number): Promise<Pelicula> {
    return this.peliculas.obtener(id);
  }

  @Roles(Rol.Admin)
  @Post()
  crear(@Body() dto: CrearPeliculaDto): Promise<Pelicula> {
    return this.peliculas.crear(dto);
  }

  @Roles(Rol.Admin)
  @Patch(':id')
  actualizar(
    @Param('id', IdPipe) id: number,
    @Body() dto: ActualizarPeliculaDto,
  ): Promise<Pelicula> {
    return this.peliculas.actualizar(id, dto);
  }

  /** Baja lógica. */
  @Roles(Rol.Admin)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  darDeBaja(@Param('id', IdPipe) id: number): Promise<void> {
    return this.peliculas.darDeBaja(id);
  }
}
