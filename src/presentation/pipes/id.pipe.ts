import {
  BadRequestException,
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';

/** Valida que un parámetro de ruta sea un entero positivo (400 si no). */
@Injectable()
export class IdPipe implements PipeTransform<string, number> {
  transform(valor: string, metadata: ArgumentMetadata): number {
    const id = Number(valor);
    if (!/^\d+$/.test(valor) || !Number.isSafeInteger(id) || id <= 0) {
      throw new BadRequestException(
        `El parámetro "${metadata.data ?? 'id'}" debe ser un entero positivo.`,
      );
    }
    return id;
  }
}
