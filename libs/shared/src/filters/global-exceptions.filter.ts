import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common';
import { Response, Request } from 'express';
import { ResponseFactory } from '../factories/response.factory';
import { ErrorDetail } from '../interfaces/error-detail.interface';
import { RequestIdUtil } from '../utils/request-id.util';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId = request.headers['x-request-id'] as string ||
                     RequestIdUtil.generate();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: ErrorDetail[] = [];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.message;
      errors = this.extractErrorDetails(exception.getResponse());
    } else if (exception instanceof Error) {
      // normalize gRPC style message if present
      const rawMessage = exception.message;
      const match = rawMessage.match(/^(\d+)\s+([A-Z_]+):\s+(.+)$/);

      if (match) {
        const grpcCode = parseInt(match[1], 10);
        message = match[3];
        status = this.mapGrpcCodeToHttp(grpcCode);
        errors = [{
          code: status.toString(),
          message
        }];
      } else {
        message = rawMessage;
        errors = [{
          code: 'INTERNAL_ERROR',
          message
        }];
      }
    }

    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      exception instanceof Error ? exception.stack : JSON.stringify(exception),
      `RequestId: ${requestId}`
    );

    const errorResponse = ResponseFactory.error(message, errors, status);
    errorResponse.setRequestId(requestId);

    response.status(status).json(errorResponse);
  }

  private extractErrorDetails(response: any): ErrorDetail[] {
    if (Array.isArray(response?.errors)) {
      return response.errors;
    }

    if (Array.isArray(response?.message)) {
      return response.message.map((msg: string, index: number) => ({
        code: `VALIDATION_ERROR_${index + 1}`,
        message: msg
      }));
    }

    if (typeof response?.message === 'string') {
      // handle gRPC string here as well
      const match = response.message.match(/^(\d+)\s+([A-Z_]+):\s+(.+)$/);
      if (match) {
        return [{
          code: this.mapGrpcCodeToHttp(parseInt(match[1], 10)).toString(),
          message: match[3]
        }];
      }
      return [{
        code: 'HTTP_EXCEPTION',
        message: response.message
      }];
    }

    return [{
      code: 'UNKNOWN_ERROR',
      message: 'An unknown error occurred'
    }];
  }

  private mapGrpcCodeToHttp(code?: number): number {
    switch (code) {
      case 6: // ALREADY_EXISTS
        return HttpStatus.CONFLICT;
      case 5: // NOT_FOUND
        return HttpStatus.NOT_FOUND;
      case 3: // INVALID_ARGUMENT
        return HttpStatus.BAD_REQUEST;
      case 7: // PERMISSION_DENIED
        return HttpStatus.FORBIDDEN;
      case 16: // UNAUTHENTICATED
        return HttpStatus.UNAUTHORIZED;
      default:
        return HttpStatus.INTERNAL_SERVER_ERROR;
    }
  }
}
