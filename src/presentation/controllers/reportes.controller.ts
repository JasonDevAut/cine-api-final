import { Controller, Get, Query } from '@nestjs/common';
import { ReporteVentasQueryDto } from '../../application/dtos/reportes.dto.js';
import { ReportesService } from '../../application/services/reportes.service.js';
import { Rol, type ReporteVentas } from '../../domain/index.js';
import { Roles } from '../decorators/roles.decorator.js';

@Controller('reportes')
@Roles(Rol.Admin)
export class ReportesController {
  constructor(private readonly reportes: ReportesService) {}

  /** Ventas por fecha: ?fecha=YYYY-MM-DD (por defecto, hoy). */
  @Get('ventas')
  ventas(@Query() query: ReporteVentasQueryDto): Promise<ReporteVentas> {
    return this.reportes.ventas(query.fecha);
  }
}
