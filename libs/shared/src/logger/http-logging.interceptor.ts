import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import pino from 'pino';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  constructor(@Inject('LOGGER') private readonly logger: pino.Logger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, ip } = req;
    const userAgent = req.headers['user-agent'];
    const startTime = Date.now();

    this.logger.info(
      { method, url, ip, userAgent },
      `Incoming Request: ${method} ${url}`,
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - startTime;
          this.logger.info(
            { method, url, duration },
            `Response Success: ${method} ${url} (${duration}ms)`,
          );
        },
        error: (err) => {
          const duration = Date.now() - startTime;
          this.logger.error(
            { method, url, duration, error: err.message },
            `Response Error: ${method} ${url} (${duration}ms)`,
          );
        },
      }),
    );
  }
}