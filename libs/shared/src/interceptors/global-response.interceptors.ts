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
import { Reflector } from "@nestjs/core";


@Injectable()
export class GlobalResponseInterceptor<T>
  implements NestInterceptor<T, BaseResponse<T>> {
  private readonly logger = new Logger(GlobalResponseInterceptor.name);

  constructor(private readonly reflector: Reflector) { }

  intercept(
    context: ExecutionContext,
    next: CallHandler
  ): Observable<BaseResponse<T>> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    const bypass = this.reflector.get<boolean>(
      "bypassResponseInterceptor",
      context.getHandler()
    );
    if (bypass) {
      this.logger.debug(`Bypassing response transformation for ${request.url}`);
      return next.handle();
    }

    const requestId =
      (request.headers["x-request-id"] as string) || RequestIdUtil.generate();
    const correlationId =
      (request.headers["x-correlation-id"] as string) || undefined;
    const ipAddress =
      request.ip ||
      request.headers['x-forwarded-for'] ||
      request.connection?.remoteAddress;
    if (response && response.setHeader) {
      response.setHeader("x-request-id", requestId);
    }

    return next
      .handle()
      .pipe(
        map((data) =>
          this.transformResponse(data, response?.statusCode || 200, requestId, correlationId, ipAddress)
        )
      );
  }

  private transformResponse<T>(
    data: T,
    statusCode: number,
    requestId: string,
    correlationId?: string,
    ipAddress?: string,
    createdBy?: string,
    updatedBy?: string,
  ): BaseResponse<T> {
    if (data instanceof BaseResponse) {
      data.setRequestId(requestId);
      data.meta.setNetworkMetadata(ipAddress, correlationId);
      data.meta.setCreatedBy(createdBy);
      data.meta.setUpdatedBy(updatedBy);
      return data;
    }

    const message = this.getStatusMessage(statusCode);
    const response = ResponseFactory.success(data, message, statusCode);
    response.setRequestId(requestId);
    response.meta.setNetworkMetadata(ipAddress, correlationId);
    response.meta.setCreatedBy(createdBy);
    response.meta.setUpdatedBy(updatedBy);
    this.logger.debug(
      `Response transformed for request ${requestId} with status ${statusCode}`
    );
    return response;
  }

  private getStatusMessage(statusCode: number): string {
    switch (statusCode) {
      case 201:
        return "Resource created successfully";
      case 202:
        return "Request accepted for processing";
      case 204:
        return "Operation completed successfully";
      default:
        return "Operation successful";
    }
  }
}
