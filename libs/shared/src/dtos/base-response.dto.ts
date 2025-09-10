import { ApiProperty } from '@nestjs/swagger';
import { ResponseStatus } from '../enums/response-status.enum';
import type { ErrorDetail, PaginationMeta, CacheMeta } from '../interfaces/error-detail.interface';
import { RequestIdUtil } from '../utils/request-id.util';
import { ServiceInfoUtil } from '../utils/service-info.util';

export class ResponseMetadata {
  @ApiProperty({ example: 'req-123e4567-e89b-12d3-a456-426614174000' })
  requestId: string;

  @ApiProperty({ example: '2025-09-10T12:00:00.000Z' })
  timestamp: string;

  @ApiProperty({ example: 'user-service' })
  service: string;

  @ApiProperty({ example: '1.0.0' })
  version: string;

  @ApiProperty({ required: false })
  pagination?: PaginationMeta;

  @ApiProperty({ required: false })
  cache?: CacheMeta;

  constructor() {
    this.requestId = RequestIdUtil.generate();
    this.timestamp = new Date().toISOString();
    this.service = ServiceInfoUtil.getServiceName();
    this.version = ServiceInfoUtil.getServiceVersion();
  }
}

export class BaseResponse<T = unknown> {
  @ApiProperty({ enum: ResponseStatus, example: ResponseStatus.SUCCESS })
  status: ResponseStatus;

  @ApiProperty({ example: 'Operation completed successfully' })
  message: string;

  @ApiProperty({ required: false })
  data?: T;

  @ApiProperty({ type: [Object], required: false })
  errors?: ErrorDetail[];

  @ApiProperty({ type: ResponseMetadata })
  meta: ResponseMetadata;

  @ApiProperty({ example: 200 })
  statusCode: number;

  constructor(
    status: ResponseStatus,
    message: string,
    data?: T,
    statusCode: number = 200,
    errors?: ErrorDetail[]
  ) {
    this.status = status;
    this.message = message;
    this.data = data;
    this.statusCode = statusCode;
    this.errors = errors;
    this.meta = new ResponseMetadata();
  }

  setRequestId(requestId: string): this {
    this.meta.requestId = requestId;
    return this;
  }

  setPagination(pagination: PaginationMeta): this {
    this.meta.pagination = pagination;
    return this;
  }

  setCache(cache: CacheMeta): this {
    this.meta.cache = cache;
    return this;
  }
}
