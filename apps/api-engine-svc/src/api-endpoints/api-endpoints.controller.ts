import { Controller } from '@nestjs/common';
import { ApiEndpointsService } from './api-endpoints.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListApiEndPointDto, UpdateApiEndPointDto } from './dto/api-endpoint.dto';

@Controller('api-endpoints')
export class ApiEndpointsController {
  constructor(private readonly apiEndpointsService: ApiEndpointsService) { }

  @GrpcMethod('ApiEngineService', 'CreateApiEndPoint')
  async createApiEndPoint(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      operationsConfig: data.operationsConfig ? JSON.parse(data.operationsConfig) : {},
      authConfig: data.authConfig ? JSON.parse(data.authConfig) : {},
      rateLimitConfig: data.rateLimitConfig ? JSON.parse(data.rateLimitConfig) : {},
      retryPolicy: data.retryPolicy ? JSON.parse(data.retryPolicy) : {},

    };
    const apiEndPoint = await this.apiEndpointsService.createApiEndpoint(parsedData);
    const response = {
      ...apiEndPoint,
      operationsConfig: JSON.stringify(apiEndPoint.operationsConfig),
      authConfig: JSON.stringify(apiEndPoint.authConfig),
      rateLimitConfig: JSON.stringify(apiEndPoint.rateLimitConfig),
      retryPolicy: JSON.stringify(apiEndPoint.retryPolicy),

    };

    return response;

  }

  @GrpcMethod('ApiEngineService', 'GetApiEndPoint')
  async getApiEndPoint(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const apiEndPoint = await this.apiEndpointsService.getApiEndPoint(id, meta);
     if (!apiEndPoint ) {
    return apiEndPoint; 
  }

    return {
      ...apiEndPoint,
      operationsConfig: JSON.stringify(apiEndPoint.operationsConfig),
      authConfig: JSON.stringify(apiEndPoint.authConfig),
      rateLimitConfig: JSON.stringify(apiEndPoint.rateLimitConfig),
      retryPolicy: JSON.stringify(apiEndPoint.retryPolicy),


    };
  };


 @GrpcMethod('ApiEngineService', 'UpdateApiEndPoint')
async updateApiEndPoint(data: { id: string; meta?: any } & UpdateApiEndPointDto) {
  const { id, meta, ...dto } = data;
  const parsedDto = {
    ...dto,
    operationsConfig: typeof dto.operationsConfig === 'string' ? JSON.parse(dto.operationsConfig) : dto.operationsConfig ,
    authConfig: typeof dto.authConfig === 'string' ? JSON.parse(dto.authConfig) : dto.authConfig ,
    rateLimitConfig: typeof dto.rateLimitConfig === 'string' ? JSON.parse(dto.rateLimitConfig) : dto.rateLimitConfig ,
    retryPolicy: typeof dto.retryPolicy === 'string' ? JSON.parse(dto.retryPolicy) : dto.retryPolicy ,
  };

  const apiEndPoint = await this.apiEndpointsService.updateApiEndpoint(id, parsedDto, meta);

  return {
    ...apiEndPoint,
    operationsConfig: typeof apiEndPoint.operationsConfig === 'object' ? JSON.stringify(apiEndPoint.operationsConfig) : apiEndPoint.operationsConfig,
    authConfig: typeof apiEndPoint.authConfig === 'object' ? JSON.stringify(apiEndPoint.authConfig) : apiEndPoint.authConfig,
    rateLimitConfig: typeof apiEndPoint.rateLimitConfig === 'object' ? JSON.stringify(apiEndPoint.rateLimitConfig) : apiEndPoint.rateLimitConfig,
    retryPolicy: typeof apiEndPoint.retryPolicy === 'object' ? JSON.stringify(apiEndPoint.retryPolicy) : apiEndPoint.retryPolicy,
  };
}

  @GrpcMethod('ApiEngineService', 'DeleteApiEndPoint')
  async deleteApiEndPoint(data: { ids: string[],meta?:any }) {
    await this.apiEndpointsService.deleteApiEndPoint(data.ids,data.meta); return {};
  }

  @GrpcMethod('ApiEngineService', 'ListApiEndPoint')
  async listApiEndPoint(payload: ListApiEndPointDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page,
      limit,
      isActive,
     apiRegistryId,
     environmentId,
     protocolId,
     authTypeId,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;
    const filters = { isActive, createdBy, updatedBy, apiRegistryId,environmentId,protocolId,authTypeId};

    const result = await this.apiEndpointsService.listApiEndpoint({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });


 const items = result.items.map((apiEndPoint) => ({
    ...apiEndPoint,
    operationsConfig: JSON.stringify(apiEndPoint.operationsConfig),
    authConfig: JSON.stringify(apiEndPoint.authConfig),
    rateLimitConfig: JSON.stringify(apiEndPoint.rateLimitConfig),
    retryPolicy: JSON.stringify(apiEndPoint.retryPolicy),
  }));
    return {
      items:items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }

}
