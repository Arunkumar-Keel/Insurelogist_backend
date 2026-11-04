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
import { RpcException } from '@nestjs/microservices';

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

    if (exception instanceof RpcException) {
      const rpcError = exception.getError();
      
      // Check if it's already a formatted ResponseFactory error
      if (this.isResponseFactoryError(rpcError)) {
        const factoryResponse = rpcError as any;
        status = factoryResponse.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
        message = factoryResponse.message || 'Internal server error';
        errors = factoryResponse.errors || [];
      } else {
        // Handle generic RpcException
        status = this.extractRpcExceptionStatus(rpcError);
        message = this.extractRpcExceptionMessage(rpcError);
        errors = this.extractRpcExceptionErrors(rpcError);
      }
    }
    // Handle HttpException
    else if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = exception.message;
      errors = this.extractErrorDetails(exception.getResponse());
    } 
    // Handle Prisma Execptions
    else if (
      exception && 
      typeof exception === 'object' && 
      'code' in exception && 
      'meta' in exception && 
      (exception as any).constructor?.name === 'PrismaClientKnownRequestError'
    ) {
      const prismaMapped = this.mapPrismaError(exception as any);
      status = prismaMapped.status;
      message = prismaMapped.message;
      errors = [{ code: (exception as any).code, message }];
    }
    // Handle generic Error
    else if (exception instanceof Error) {
      const errorInfo = this.parseErrorMessage(exception.message);
      status = errorInfo.status;
      message = errorInfo.message;
      errors = errorInfo.errors;
    }

    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      exception instanceof Error ? exception.stack : JSON.stringify(exception),
      `RequestId: ${requestId}`
    );

    // Use the non-throwing method to create error response
    const errorResponse = ResponseFactory.createErrorResponse(message, errors, status);
    errorResponse.setRequestId(requestId);

    response.status(status).json(errorResponse);
  }

  private isResponseFactoryError(error: any): boolean {
    return error && 
           typeof error === 'object' && 
           'success' in error && 
           'message' in error && 
           'statusCode' in error &&
           'meta' in error;
  }

  private extractRpcExceptionStatus(rpcError: any): number {
    if (typeof rpcError === 'object' && rpcError !== null) {
      // Handle gRPC style errors
      if (rpcError.code) {
        return this.mapGrpcCodeToHttp(rpcError.code);
      }
      // Handle status in error object
      if (rpcError.status) {
        return rpcError.status;
      }
      // Handle statusCode in error object
      if (rpcError.statusCode) {
        return rpcError.statusCode;
      }
    }
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private extractRpcExceptionMessage(rpcError: any): string {
    if (typeof rpcError === 'string') {
      return rpcError;
    }
    if (typeof rpcError === 'object' && rpcError !== null) {
      return rpcError.message || rpcError.details || 'RPC error occurred';
    }
    return 'RPC error occurred';
  }

  private extractRpcExceptionErrors(rpcError: any): ErrorDetail[] {
    if (typeof rpcError === 'object' && rpcError !== null) {
      // If errors array is already present
      if (Array.isArray(rpcError.errors)) {
        return rpcError.errors;
      }
      // If it's a validation error with details
      if (rpcError.details) {
        return [{
          code: rpcError.code || 'RPC_ERROR',
          message: rpcError.details
        }];
      }
    }
    return [];
  }

  private mapPrismaError(error: any): { status: number, message: string } {
    switch (error.code) {
      case 'P2002':
        return { 
          status: HttpStatus.CONFLICT, 
          message: `Unique constraint failed on the fields: ${(error.meta?.target as string[])?.join(', ') || 'unknown'}` 
        };
      case 'P2025':
        return { 
          status: HttpStatus.NOT_FOUND, 
          message: 'Record to update/delete not found or is inactive' 
        };
      case 'P2003':
        return { 
          status: HttpStatus.BAD_REQUEST, 
          message: `Foreign key constraint failed on the field: ${error.meta?.field_name || 'unknown'}` 
        };
      default:
        return { 
          status: HttpStatus.INTERNAL_SERVER_ERROR, 
          message: 'Database relationship constraint error' 
        };
    }
  }

  private parseErrorMessage(errorMessage: string): { status: number; message: string; errors: ErrorDetail[] } {
    // Normalize gRPC style message if present (e.g., "5 NOT_FOUND: User does not exist" or "500 undefined: Backend Down.")
    const match = errorMessage.match(/^(\d+)\s+([A-Za-z_]+):\s+(.+)$/);

    if (match) {
      const grpcCode = parseInt(match[1], 10);
      const message = match[3];
      const status = this.mapGrpcCodeToHttp(grpcCode);
      
      return {
        status,
        message,
        errors: [{
          code: status.toString(),
          message
        }]
      };
    }

    // Try text-matching standard raw Error string content to recover
    const lowerMessage = errorMessage.toLowerCase();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';

    if (lowerMessage.includes('not found') || lowerMessage.includes('does not exist')) {
      status = HttpStatus.NOT_FOUND;
      code = 'NOT_FOUND';
    } else if (lowerMessage.includes('already exists') || lowerMessage.includes('duplicate')) {
      status = HttpStatus.CONFLICT;
      code = 'ALREADY_EXISTS';
    } else if (lowerMessage.includes('invalid') || lowerMessage.includes('validation')) {
      status = HttpStatus.BAD_REQUEST;
      code = 'BAD_REQUEST';
    }

    return {
      status,
      message: errorMessage,
      errors: [{
        code,
        message: errorMessage
      }]
    };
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
      // Handle gRPC string here as well
      const match = response.message.match(/^(\d+)\s+([A-Za-z_]+):\s+(.+)$/);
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
      case 14: // UNAVAILABLE
        return HttpStatus.SERVICE_UNAVAILABLE;
      case 16: // UNAUTHENTICATED
        return HttpStatus.UNAUTHORIZED;
      default:
        if (code && code >= 400 && code < 600) {
          return code;
        }
        return HttpStatus.INTERNAL_SERVER_ERROR;
    }
  }
}