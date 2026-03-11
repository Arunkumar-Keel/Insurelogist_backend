import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class GrpcLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const rpcCtx = context.switchToRpc();
    const data = rpcCtx.getData();
    const start = Date.now();

    const handler = context.getHandler().name;
    const className = context.getClass().name;

    return next.handle().pipe(
      tap((response) => {
        this.logger.info(
          {
            service: className,
            method: handler,
            request: data,
            response,
            duration: Date.now() - start,
          },
          'gRPC call completed',
        );
      }),

      catchError((error) => {
        this.logger.error(
          {
            service: className,
            method: handler,
            request: data,
            duration: Date.now() - start,
            error: {
              message: error?.message,
              stack: error?.stack,
            },
          },
          '🚨 gRPC call failed',
        );

        return throwError(() => error);
      }),
    );
  }
}
