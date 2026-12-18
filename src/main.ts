import './infrastructure/config/entorno.js';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { APP_CONFIG, type AppConfig } from './infrastructure/config/app-config.js';
import { FileLogger } from './infrastructure/logging/file-logger.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(FileLogger));
  app.enableShutdownHooks();

  // Validación de datos: DTOs con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const config = app.get<AppConfig>(APP_CONFIG);
  await app.listen(config.port);

  const logger = new Logger('Bootstrap');
  logger.log(`api-cine escuchando en el puerto ${config.port} (${config.nodeEnv})`);
  logger.log(`Logs en ${app.get(FileLogger).rutaArchivoActual()}`);
}

await bootstrap();
