import { Global, Module } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../infrastructure/config/app-config.js';
import { FileLogger } from '../infrastructure/logging/file-logger.js';

@Global()
@Module({
  providers: [
    {
      provide: FileLogger,
      inject: [APP_CONFIG],
      useFactory: (c: AppConfig) => new FileLogger(c.logDir),
    },
  ],
  exports: [FileLogger],
})
export class LoggingModule {}
