import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { BaseResponse } from '../dtos/base-response.dto';
import { ResponseFactory } from '../factories/response.factory';
import { RequestIdUtil } from '../utils/request-id.util';

@Injectable()
export class GlobalResponseInterceptor<T> implements NestInterceptor<T, BaseResponse<T>> {
  private readonly logger = new Logger(GlobalResponseInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<BaseResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    // Extract or generate request ID
    const requestId = request.headers['x-request-id'] as string || 
                     RequestIdUtil.generate();

    // Set request ID in response headers
    if (response && response.setHeader) {
      response.setHeader('x-request-id', requestId);
    }

    return next.handle().pipe(
      map(data => this.transformResponse(data, response?.statusCode || 200, requestId))
    );
  }

  private transformResponse<T>(data: T, statusCode: number, requestId: string): BaseResponse<T> {
    // If data is already a BaseResponse, update requestId and return
    if (data instanceof BaseResponse) {
      data.setRequestId(requestId);
      return data;
    }

    // Create new response wrapper
    const message = this.getStatusMessage(statusCode);
    const response = ResponseFactory.success(data, message, statusCode);
    response.setRequestId(requestId);

    this.logger.debug(`Response transformed for request ${requestId} with status ${statusCode}`);
    return response;
  }

  private getStatusMessage(statusCode: number): string {
    switch (statusCode) {
      case 201: return 'Resource created successfully';
      case 202: return 'Request accepted for processing';
      case 204: return 'Operation completed successfully';
      default: return 'Operation successful';
    }
  }
}
