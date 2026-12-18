import { SetMetadata } from '@nestjs/common';

export const ES_PUBLICA = 'esPublica';

/** Marca una ruta como pública: no exige token. */
export const Public = () => SetMetadata(ES_PUBLICA, true);
