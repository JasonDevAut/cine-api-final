import { Module } from '@nestjs/common';
import { ReportesService } from '../application/services/reportes.service.js';
import { REPORTES_REPOSITORY } from '../domain/index.js';
import { SqlReportesRepository } from '../infrastructure/persistence/sql-reportes.repository.js';
import { ReportesController } from '../presentation/controllers/reportes.controller.js';

@Module({
  controllers: [ReportesController],
  providers: [ReportesService, { provide: REPORTES_REPOSITORY, useClass: SqlReportesRepository }],
})
export class ReportesModule {}
