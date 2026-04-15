import { Module, Global } from '@nestjs/common';
import pino from 'pino';
import { join } from 'node:path';
import * as fs from 'node:fs';
import { HttpLoggingInterceptor } from './http-logging.interceptor';

const logDir = join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

const resolvedLevel = process.env.LOG_LEVEL || "debug";

const logger = pino({
  level: resolvedLevel,
  transport: {
    targets: [
      {
        // Console target: honour the full LOG_LEVEL so debug/verbose logs are visible
        target: "pino-pretty",
        level: resolvedLevel,
        options: {
          colorize: true,
          translateTime: "SYS:HH:MM:ss.l",
          ignore: "pid,hostname",
          singleLine: false,
        },
      },
      {
        // File target: keep at "info" to avoid bloating log files
        target: "pino/file",
        level: "info",
        options: {
          destination: join(logDir, `${process.env.SERVICE_NAME || "app"}.log`),
          mkdir: true,
          append: true,
        },
      },
    ],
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
