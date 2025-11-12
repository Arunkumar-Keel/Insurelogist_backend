import { ApiProperty } from '@nestjs/swagger';
import type { ErrorDetail, PaginationMeta, CacheMeta } from '../interfaces/error-detail.interface';
import { RequestIdUtil } from '../utils/request-id.util';
import { ServiceInfoUtil } from '../utils/service-info.util';

export class ResponseMetadata {
  @ApiProperty({ example: 'req-123e4567-e89b-12d3-a456-426614174000' })
  requestId: string;

  @ApiProperty({ example: 'corr-987e6543-b21b-45c7-9f22-123456789abc', required: false })
  correlationId?: string;

  @ApiProperty({ example: '192.168.1.10', required: false })
  ip?: string;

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
 @ApiProperty({ example: 'user123', required: false })
  createdBy?: string;
@ApiProperty({ example: 'user123', required: false })
  updatedBy?: string;
  constructor(partial?: Partial<ResponseMetadata>) {
    this.requestId = partial?.requestId ?? RequestIdUtil.generate();
    this.correlationId = partial?.correlationId ?? undefined;
    this.ip = partial?.ip ?? undefined;
    this.timestamp = new Date().toISOString();
    this.service = ServiceInfoUtil.getServiceName();
    this.version = ServiceInfoUtil.getServiceVersion();
    this.createdBy = partial?.createdBy ?? undefined;
    this.updatedBy = partial?.updatedBy ?? undefined;

  }
  setNetworkMetadata(ip?: string, correlationId?: string): this {
    if (ip) this.ip = ip;
    if (correlationId) this.correlationId = correlationId;
    return this;
  }
   setCreatedBy(createdBy?: string): this {
    if (createdBy) this.createdBy = createdBy;
    return this;
  }
   setUpdatedBy(updatedBy?: string): this {
    if (updatedBy) this.updatedBy = updatedBy;
    return this;
  }
}
export class BaseResponse<T = unknown> {
  @ApiProperty({ example: true })
  success: boolean;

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
    success: boolean,
    message: string,
    data?: T,
    statusCode: number = 200,
    errors?: ErrorDetail[]
  ) {
    this.success = success;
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

