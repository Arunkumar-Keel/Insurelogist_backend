import { RpcException } from '@nestjs/microservices';
import { BaseResponse } from '../dtos/base-response.dto';
import { ErrorDetail } from '../interfaces/error-detail.interface';
import { status } from '@grpc/grpc-js';

export class ResponseFactory {

  // Generic error for reuse
  static error(message: string, errors: ErrorDetail[] = [], httpStatus: number = 400, grpcCode?: number): never {
    const response = ResponseFactory.createErrorResponse(message, errors, httpStatus);

    // If grpcCode is provided, attach it for gRPC transport
    if (grpcCode !== undefined) {
      throw new RpcException({ ...response, code: grpcCode });
    }

    // Default: throw RpcException anyway for gRPC + HTTP uniformity
    throw new RpcException({ ...response, code: ResponseFactory.mapHttpToGrpcCode(httpStatus) });
  }
static success<T>(
  data: T,
  message: string = 'Operation successful',
  statusCode: number = 200
): BaseResponse<T> {
  return new BaseResponse(true, message, data, statusCode);
}
static created<T>(
  data: T,
  message: string = 'Resource created successfully'
): BaseResponse<T> {
  return new BaseResponse(true, message, data, 201);
}
  static notFound(message: string = 'Resource not found'): never {
    return ResponseFactory.error(message, [{ code: 'NOT_FOUND', message }], 404, status.NOT_FOUND);
  }

  static conflict(message: string = 'Resource already exists'): never {
    return ResponseFactory.error(message, [{ code: 'ALREADY_EXISTS', message }], 409, status.ALREADY_EXISTS);
  }

  static unauthorized(message: string = 'Unauthorized'): never {
    return ResponseFactory.error(message, [{ code: 'UNAUTHORIZED', message }], 401, status.UNAUTHENTICATED);
  }

  static forbidden(message: string = 'Forbidden'): never {
    return ResponseFactory.error(message, [{ code: 'FORBIDDEN', message }], 403, status.PERMISSION_DENIED);
  }

  static validationError(errors: ErrorDetail[], message: string = 'Validation failed'): never {
    return ResponseFactory.error(message, errors, 422, status.INVALID_ARGUMENT);
  }

  static createErrorResponse(message: string, errors: ErrorDetail[] = [], statusCode: number = 400): BaseResponse<null> {
    return new BaseResponse(false, message, null, statusCode, errors);
  }
static badRequest(message: string = 'Bad request'): never {
  return ResponseFactory.error(
    message,
    [{ code: 'BAD_REQUEST', message }],
    400,
    status.INVALID_ARGUMENT
  );
}
static internalError(message: string = 'Internal server error'): never {
  return ResponseFactory.error(
    message,
    [{ code: 'INTERNAL_ERROR', message }],
    500,
    status.INTERNAL
  );
}
static requestTimeout(message: string = 'Request timeout'): never {
  return ResponseFactory.error(
    message,
    [{ code: 'REQUEST_TIMEOUT', message }],
    408,
    status.DEADLINE_EXCEEDED
  );
}

static serviceUnavailable(message: string = 'Service unavailable'): never {
  return ResponseFactory.error(
    message,
    [{ code: 'SERVICE_UNAVAILABLE', message }],
    503,
    status.UNAVAILABLE
  );
}
static payloadTooLarge(message: string = 'Payload too large'): never {
  return ResponseFactory.error(
    message,
    [{ code: 'PAYLOAD_TOO_LARGE', message }],
    413,
    status.RESOURCE_EXHAUSTED
  );
}

  private static mapHttpToGrpcCode(httpStatus: number): number {
    switch (httpStatus) {
      case 400: return status.INVALID_ARGUMENT;
      case 401: return status.UNAUTHENTICATED;
      case 403: return status.PERMISSION_DENIED;
      case 404: return status.NOT_FOUND;
      case 409: return status.ALREADY_EXISTS;
      case 422: return status.INVALID_ARGUMENT;
    case 500: return status.INTERNAL;
    case 503: return status.UNAVAILABLE;
    case 413: return status.RESOURCE_EXHAUSTED;
    default: return status.UNKNOWN; 
  }
  }
}
