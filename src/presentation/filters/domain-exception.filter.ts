import { STATUS_CODES } from 'node:http';
import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError, type TipoErrorDominio } from '../../domain/index.js';

const ESTADO_POR_TIPO: Record<TipoErrorDominio, number> = {
  VALIDACION: HttpStatus.BAD_REQUEST,
  PROHIBIDO: HttpStatus.FORBIDDEN,
  NO_ENCONTRADO: HttpStatus.NOT_FOUND,
  CONFLICTO: HttpStatus.CONFLICT,
  EXPIRADO: HttpStatus.GONE,
  NO_PROCESABLE: HttpStatus.UNPROCESSABLE_ENTITY,
  NO_DISPONIBLE: HttpStatus.SERVICE_UNAVAILABLE,
};

export interface CuerpoError {
  statusCode: number;
  error: string;
  message: string | string[];
  detalles?: Record<string, unknown>;
  path: string;
  timestamp: string;
}

/**
 * Filtro global de errores: traduce los errores de dominio a HTTP y normaliza
 * todas las respuestas de error al mismo formato JSON. Los errores no
 * controlados responden 500 sin exponer detalles internos (sí quedan en el log).
 */
@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errores');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Error interno del servidor.';
    let detalles: Record<string, unknown> | undefined;

    if (exception instanceof DomainError) {
      statusCode = ESTADO_POR_TIPO[exception.tipo];
      message = exception.message;
      detalles = exception.detalles;
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const respuesta = exception.getResponse();
      message =
        typeof respuesta === 'string'
          ? respuesta
          : ((respuesta as { message?: string | string[] }).message ?? exception.message);
    }

    if (statusCode >= 500 && !(exception instanceof DomainError)) {
      const error = exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(`${req.method} ${req.originalUrl} → ${error.message}`, error.stack);
    }

    const cuerpo: CuerpoError = {
      statusCode,
      error: STATUS_CODES[statusCode] ?? 'Error',
      message,
      ...(detalles ? { detalles } : {}),
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    };

    res.status(statusCode).json(cuerpo);
  }
}
