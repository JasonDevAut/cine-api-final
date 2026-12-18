import { Injectable, UnsupportedMediaTypeException, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

const METODOS_CON_CUERPO = new Set(['POST', 'PUT', 'PATCH']);

/**
 * Middleware de validación de peticiones: las peticiones POST, PUT y PATCH que
 * envían cuerpo deben ser JSON (`Content-Type: application/json`); si no, 415.
 * La validación del contenido del cuerpo la hacen los DTOs con ValidationPipe.
 */
@Injectable()
export class RequestValidationMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction): void {
    if (METODOS_CON_CUERPO.has(req.method) && tieneCuerpo(req) && !req.is('application/json')) {
      throw new UnsupportedMediaTypeException(
        `Content-Type no soportado (${req.headers['content-type'] ?? 'ninguno'}). Use application/json.`,
      );
    }
    next();
  }
}

function tieneCuerpo(req: Request): boolean {
  const largo = Number(req.headers['content-length'] ?? 0);
  return largo > 0 || req.headers['transfer-encoding'] !== undefined;
}
