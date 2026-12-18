import { createWriteStream, mkdirSync, type WriteStream } from 'node:fs';
import { join } from 'node:path';
import { ConsoleLogger, type LoggerService, type OnApplicationShutdown } from '@nestjs/common';

type Nivel = 'INFO' | 'ERROR' | 'WARN' | 'DEBUG' | 'VERBOSE' | 'FATAL';

/**
 * Logger de la aplicación: escribe en consola (formato de Nest) y además en
 * `LOG_DIR/log-YYYY-MM-DD.log`, donde la fecha es la fecha local del servidor.
 * Al cambiar de día abre el archivo nuevo sin reiniciar la aplicación.
 *
 * Se registra con `app.useLogger()`, así todo lo que usa `Logger` de Nest
 * (middleware HTTP, filtro de errores, job de vencimiento, arranque) llega aquí.
 */
export class FileLogger implements LoggerService, OnApplicationShutdown {
  private readonly consola = new ConsoleLogger();
  private stream: WriteStream | null = null;
  private fechaArchivo: string | null = null;

  constructor(private readonly directorio: string) {
    mkdirSync(directorio, { recursive: true });
  }

  log(message: unknown, ...params: unknown[]): void {
    this.consola.log(message, ...params);
    this.escribir('INFO', message, params);
  }

  error(message: unknown, ...params: unknown[]): void {
    this.consola.error(message, ...params);
    this.escribir('ERROR', message, params, true);
  }

  warn(message: unknown, ...params: unknown[]): void {
    this.consola.warn(message, ...params);
    this.escribir('WARN', message, params);
  }

  debug(message: unknown, ...params: unknown[]): void {
    this.consola.debug(message, ...params);
    this.escribir('DEBUG', message, params);
  }

  verbose(message: unknown, ...params: unknown[]): void {
    this.consola.verbose(message, ...params);
    this.escribir('VERBOSE', message, params);
  }

  fatal(message: unknown, ...params: unknown[]): void {
    this.consola.fatal(message, ...params);
    this.escribir('FATAL', message, params, true);
  }

  /** Ruta del archivo de log de hoy. */
  rutaArchivoActual(): string {
    return join(this.directorio, `log-${fechaLocal(new Date())}.log`);
  }

  onApplicationShutdown(): void {
    this.stream?.end();
    this.stream = null;
  }

  private escribir(nivel: Nivel, message: unknown, params: unknown[], conStack = false): void {
    // Nest llama: log(msg, contexto) y error(msg, stack?, contexto?)
    const resto = params.filter((p) => p !== undefined);
    const contexto =
      resto.length > 0 && typeof resto.at(-1) === 'string' ? (resto.pop() as string) : 'App';
    const stack = conStack && typeof resto[0] === 'string' ? (resto.shift() as string) : undefined;

    const ahora = new Date();
    let linea = `${marcaDeTiempo(ahora)} [${nivel}] [${contexto}] ${aTexto(message)}`;
    if (resto.length > 0) linea += ` ${resto.map(aTexto).join(' ')}`;
    if (stack) linea += `\n${stack}`;

    this.archivoDelDia(ahora).write(`${linea}\n`);
  }

  /** Devuelve el stream del archivo de la fecha indicada; rota si cambió el día. */
  private archivoDelDia(ahora: Date): WriteStream {
    const fecha = fechaLocal(ahora);
    if (this.stream === null || this.fechaArchivo !== fecha) {
      this.stream?.end();
      this.fechaArchivo = fecha;
      this.stream = createWriteStream(join(this.directorio, `log-${fecha}.log`), { flags: 'a' });
    }
    return this.stream;
  }
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD en hora local. */
export function fechaLocal(d: Date): string {
  return `${d.getFullYear()}-${dosDigitos(d.getMonth() + 1)}-${dosDigitos(d.getDate())}`;
}

/** 2026-12-17T15:04:05.123-05:00 (hora local con desfase). */
function marcaDeTiempo(d: Date): string {
  const offset = -d.getTimezoneOffset();
  const signo = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return (
    `${fechaLocal(d)}T${dosDigitos(d.getHours())}:${dosDigitos(d.getMinutes())}:${dosDigitos(d.getSeconds())}.${ms}` +
    `${signo}${dosDigitos(Math.floor(abs / 60))}:${dosDigitos(abs % 60)}`
  );
}

function aTexto(valor: unknown): string {
  if (typeof valor === 'string') return valor;
  if (valor instanceof Error) return valor.stack ?? valor.message;
  try {
    return JSON.stringify(valor);
  } catch {
    return String(valor);
  }
}
