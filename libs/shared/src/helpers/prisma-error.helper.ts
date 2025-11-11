import {
  Catch,
  ArgumentsHost,
} from '@nestjs/common';
import {
  BaseRpcExceptionFilter,
  RpcException,
} from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { throwError, Observable } from 'rxjs';

interface PrismaKnownRequestError extends Error {
  code: string;
  meta?: Record<string, any>;
  clientVersion: string;
}

@Catch()
export class PrismaExceptionFilter extends BaseRpcExceptionFilter {
  catch(exception: any, host: ArgumentsHost): Observable<any> {
    if (!this.isPrismaError(exception)) {
      return super.catch(exception, host);
    }

    let code = status.INTERNAL;
    let message = 'Internal server error';

    switch (exception.code) {
      case 'P2002': {
        const target = Array.isArray(exception.meta?.target)
          ? (exception.meta.target as string[]).join(', ')
          : 'field';
        code = status.ALREADY_EXISTS;
        message = `Record with this ${target} already exists`;
        break;
      }

//       case 'P2003':
//         code = status.NOT_FOUND;
//         message = `Referenced entity does not exist. Please check related foreign keys.`;
//         break;

//       case 'P2025':
//         code = status.NOT_FOUND;
//         message = `Record not found for the requested operation.`;
//         break;

//       default:
//         code = status.INTERNAL;
//         message = `Unexpected Prisma error (${exception.code}): ${exception.message}`;
//         break;
//     }

    console.error('Prisma error caught globally:', exception);

    return throwError(() => new RpcException({ code, message }));
  }

  private isPrismaError(exception: any): exception is PrismaKnownRequestError {
    return (
      exception &&
      typeof exception === 'object' &&
      'code' in exception &&
      'clientVersion' in exception &&
      typeof exception.code === 'string' &&
      exception.code.startsWith('P')
    );
  }
}