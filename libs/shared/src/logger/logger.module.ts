import { Module, Global } from '@nestjs/common';
import pino from 'pino';
import { join } from 'node:path';
import * as fs from 'node:fs';
import { HttpLoggingInterceptor } from './http-logging.interceptor';

const logDir = join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino/file',
    options: {
      destination: join(logDir, `${process.env.SERVICE_NAME || 'app'}.log`),
      mkdir: true,
      append: true,
    },
  },
});

@Global()
@Module({
  providers: [
    { provide: 'LOGGER', useValue: logger },
    HttpLoggingInterceptor,
  ],
  exports: ['LOGGER', HttpLoggingInterceptor],
})
export class AppLoggerModule {}
