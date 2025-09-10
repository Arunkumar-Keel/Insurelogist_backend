import { BaseResponse } from '../dtos/base-response.dto';
import { ResponseStatus } from '../enums/response-status.enum';
import { ErrorDetail, PaginationMeta, CacheMeta } from '../interfaces/error-detail.interface';

export class ResponseFactory {
  static success<T>(
    data: T,
    message: string = 'Operation successful',
    statusCode: number = 200
  ): BaseResponse<T> {
    return new BaseResponse(ResponseStatus.SUCCESS, message, data, statusCode);
  }

  static created<T>(
    data: T,
    message: string = 'Resource created successfully'
  ): BaseResponse<T> {
    return new BaseResponse(ResponseStatus.SUCCESS, message, data, 201);
  }

  static error(
    message: string,
    errors: ErrorDetail[] = [],
    statusCode: number = 400
  ): BaseResponse<null> {
    return new BaseResponse(ResponseStatus.ERROR, message, null, statusCode, errors);
  }

  static partial<T>(
    data: T,
    message: string,
    errors: ErrorDetail[],
    statusCode: number = 206
  ): BaseResponse<T> {
    return new BaseResponse(ResponseStatus.PARTIAL, message, data, statusCode, errors);
  }

  static noContent(message: string = 'Operation completed successfully'): BaseResponse<null> {
    return new BaseResponse(ResponseStatus.SUCCESS, message, null, 204);
  }

  static notFound(message: string = 'Resource not found'): BaseResponse<null> {
    return ResponseFactory.error(
      message,
      [{ code: 'NOT_FOUND', message }],
      404
    );
  }

  static unauthorized(message: string = 'Unauthorized access'): BaseResponse<null> {
    return ResponseFactory.error(
      message,
      [{ code: 'UNAUTHORIZED', message }],
      401
    );
  }

  static forbidden(message: string = 'Access forbidden'): BaseResponse<null> {
    return ResponseFactory.error(
      message,
      [{ code: 'FORBIDDEN', message }],
      403
    );
  }

  static validationError(
    errors: ErrorDetail[],
    message: string = 'Validation failed'
  ): BaseResponse<null> {
    return ResponseFactory.error(message, errors, 422);
  }

  static paginatedSuccess<T>(
    data: T[],
    pagination: PaginationMeta,
    message: string = 'Data retrieved successfully'
  ): BaseResponse<T[]> {
    return ResponseFactory.success(data, message).setPagination(pagination);
  }
}
