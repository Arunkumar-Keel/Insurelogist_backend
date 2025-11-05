import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { join } from 'path';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: 'info',
        transport: {
          target: 'pino-rotating-file',
          options: {
            filename: join(__dirname, '../../logs/api-%DATE%.log'),
            frequency: 'daily', 
            maxFiles: 7,        
            verbose: true,
          },
        },
      },
    }),
  ],
  exports: [LoggerModule],
})
export class AppLoggerModule {}