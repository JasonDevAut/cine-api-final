/**
 * Preparación del entorno. Se importa como PRIMERA línea de main.ts para que
 * corra antes que cualquier otro módulo (en ESM los imports se evalúan primero):
 *
 * 1. Carga el .env (si existe). Las variables ya definidas en el entorno
 *    (Docker, CI) tienen prioridad sobre el archivo.
 * 2. Fija la zona horaria (TZ, por defecto America/Lima): el archivo de log
 *    usa la fecha local y SQL Server guarda las funciones en hora de Perú.
 * 3. Valida las variables. Si falta una obligatoria (p. ej. PORT) el proceso
 *    termina con un mensaje que la nombra.
 */
import { existsSync } from 'node:fs';
import { esquemaEntorno } from './env.validation.js';

if (existsSync('.env')) process.loadEnvFile('.env');

process.env.TZ ||= 'America/Lima';

const { error } = esquemaEntorno.validate(process.env, { abortEarly: false });
if (error) {
  const detalle = error.details.map((d) => `  - ${d.message}`).join('\n');
  process.stderr.write(
    `\nConfiguración inválida. Revise el archivo .env (ver .env.example):\n${detalle}\n\n`,
  );
  process.exit(1);
}
