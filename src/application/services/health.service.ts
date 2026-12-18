import { Inject, Injectable } from '@nestjs/common';
import { INDICADORES_SALUD, type IndicadorSalud } from '../../domain/index.js';

export interface EstadoSalud {
  status: 'ok' | 'error';
  servicios: Record<string, 'up' | 'down'>;
  timestamp: string;
}

@Injectable()
export class HealthService {
  constructor(@Inject(INDICADORES_SALUD) private readonly indicadores: IndicadorSalud[]) {}

  async verificar(): Promise<EstadoSalud> {
    const resultados = await Promise.all(
      this.indicadores.map(async (i) => [i.nombre, (await i.verificar()) ? 'up' : 'down'] as const),
    );
    const servicios: Record<string, 'up' | 'down'> = {
      api: 'up',
      ...Object.fromEntries(resultados),
    };
    return {
      status: Object.values(servicios).every((s) => s === 'up') ? 'ok' : 'error',
      servicios,
      timestamp: new Date().toISOString(),
    };
  }
}
