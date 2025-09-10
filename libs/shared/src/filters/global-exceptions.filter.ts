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
      message = exception.message;
      errors = [{
        code: 'INTERNAL_ERROR',
        message: exception.message
      }];
    }

    // Log the error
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
}
