import { Controller } from '@nestjs/common';
import { ApiOperationService } from './api-operation.service';
import { GrpcMethod } from '@nestjs/microservices';
import { UpdateApiOperationDto, ListApiOperationDto } from './dto/api-operation.dto';

@Controller('api-operation')
export class ApiOperationController {
  constructor(private readonly apiOperationService: ApiOperationService) { }

  @GrpcMethod('ApiEngineService', 'CreateApiOperation')
  async createApiOperation(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      headersConfig: data.headersConfig ? JSON.parse(data.headersConfig) : {},
      payloadExample: data.payloadExample ? JSON.parse(data.payloadExample) : {},


    };
    const apiOperation = await this.apiOperationService.createApiOperation(parsedData);
    const response = {
      ...apiOperation,
      headersConfig: JSON.stringify(apiOperation.headersConfig),
      payloadExample: JSON.stringify(apiOperation.payloadExample),

    };

    return response;

  }

  @GrpcMethod('ApiEngineService', 'GetApiOperation')
  async getApiOperation(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const apiOperation = await this.apiOperationService.getApiOperation(id, meta);
    if (!apiOperation) return apiOperation;
    return {
      ...apiOperation,
      headersConfig: JSON.stringify(apiOperation.headersConfig),
      payloadExample: JSON.stringify(apiOperation.payloadExample),

    };
  };


  @GrpcMethod('ApiEngineService', 'getApiSchema')
  async getApiSchema(payload: { requestSchemaId: string; apiCategoryId: string }) {
    const { requestSchemaId, apiCategoryId } = payload;
    const apiOperation = await this.apiOperationService.getApiOperationSchema(requestSchemaId, apiCategoryId);
    if (!apiOperation) {
      throw new Error('API Operation not found');
    }
    return {
      ...apiOperation,
      headersConfig: JSON.stringify(apiOperation.headersConfig),
      payloadExample: JSON.stringify(apiOperation.payloadExample),

    };
  };

  @GrpcMethod('ApiEngineService', 'getApiSchemaResponse')
  async getApiSchemaResponse(payload: { responseSchemaId: string; apiCategoryId: string }) {
    const { responseSchemaId, apiCategoryId } = payload;
    const apiOperation = await this.apiOperationService.getApiOperationResponseSchema(responseSchemaId, apiCategoryId);
     if (!apiOperation) {
      throw new Error('API Operation not found');
    }
    return {
      ...apiOperation,
      headersConfig: JSON.stringify(apiOperation.headersConfig),
      payloadExample: JSON.stringify(apiOperation.payloadExample),

    };
  };


  @GrpcMethod('ApiEngineService', 'UpdateApiOperation')
  async updateApiOperation(data: { id: string; meta?: any } & UpdateApiOperationDto) {
    const { id, meta, ...dto } = data;
    const parsedDto = {
      ...dto,
      headersConfig: typeof dto.headersConfig === 'string' ? JSON.parse(dto.headersConfig) : dto.headersConfig,
      payloadExample: typeof dto.payloadExample === 'string' ? JSON.parse(dto.payloadExample) : dto.payloadExample,

    };

    const apiOperation = await this.apiOperationService.updateApiOperation(id, parsedDto, meta);

    return {
      ...apiOperation,
      headersConfig: typeof apiOperation.headersConfig === 'object' ? JSON.stringify(apiOperation.headersConfig) : apiOperation.headersConfig,
      payloadExample: typeof apiOperation.payloadExample === 'object' ? JSON.stringify(apiOperation.payloadExample) : apiOperation.payloadExample,

    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteApiOperation')
  async deleteApiOperation(data: { ids: string[], meta?: any }) {
    await this.apiOperationService.deleteApiOperation(data.ids, data.meta); return {};
  }

  @GrpcMethod('ApiEngineService', 'ListApiOperation')
  async listApiOperation(payload: ListApiOperationDto): Promise<{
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
      apiEndpointId,
      operationCode,
      apiCategoryId,
      requestSchemaId,
      notificationSchemaId,
      protocolId,
      httpMethodId,
      graphqlOperationTypeId,
      version,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;
    const filters = { isActive, createdBy, updatedBy, apiRegistryId, apiEndpointId, operationCode, apiCategoryId, requestSchemaId, notificationSchemaId, version, protocolId, httpMethodId, graphqlOperationTypeId };

    const result = await this.apiOperationService.listApiOperation({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });


    const items = result.items.map(apiOperation => ({
      ...apiOperation,
      headersConfig: JSON.stringify(apiOperation?.headersConfig ?? {}),
      payloadExample: JSON.stringify(apiOperation?.payloadExample ?? {}),
    }));

    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }
}
