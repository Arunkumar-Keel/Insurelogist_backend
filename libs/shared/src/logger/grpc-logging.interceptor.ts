import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { PinoLogger } from 'nestjs-pino';

@Injectable()
export class GrpcLoggingInterceptor implements NestInterceptor {
  constructor(private readonly logger: PinoLogger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const rpcCtx = context.switchToRpc();
    const data = rpcCtx.getData();
    const start = Date.now();

    return next.handle().pipe(
      tap((response) => {
        const handler = context.getHandler().name;
        const className = context.getClass().name;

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
    );
  }
}
