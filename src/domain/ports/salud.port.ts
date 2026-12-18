/** Verifica si una dependencia externa responde (para /health). */
export interface IndicadorSalud {
  readonly nombre: string;
  verificar(): Promise<boolean>;
}

export const INDICADORES_SALUD = Symbol('INDICADORES_SALUD');
