import { Controller } from '@nestjs/common';
import { ApiRegistryService } from './api-registry.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateApiRegistryDto, ListApiRegistryDto, UpdateApiRegistryDto } from './dto/api-registry.dto';

@Controller('api-registry')
export class ApiRegistryController {
  constructor(private readonly apiRegistryService: ApiRegistryService) { }

  @GrpcMethod('ApiEngineService', 'CreateApiRegistry')
  async createApiRegistry(data: CreateApiRegistryDto & { meta?: any }) {
    const apiregistry = await this.apiRegistryService.createApiRegistry(data);
    return apiregistry;

  }

  @GrpcMethod('ApiEngineService', 'GetApiRegistry')
  async getApiRegistry(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const apiregistry = await this.apiRegistryService.getApiRegistry(id, meta);
    return apiregistry
  };


  @GrpcMethod('ApiEngineService', 'UpdateApiRegistry')
  async updateApiRegistry(data: { id: string, meta?: any } & UpdateApiRegistryDto) {
    const { id, meta, ...dto } = data;
    const field = await this.apiRegistryService.updateApiRegistry(id, dto, meta);
    return field;

  }

  @GrpcMethod('ApiEngineService', 'DeleteApiRegistry')
  async deleteApiRegistry(data: { ids: string[], meta?: any }) {
    await this.apiRegistryService.deleteApiRegistry(data.ids, data.meta); return {};
  }

  @GrpcMethod('ApiEngineService', 'ListApiRegistry')
async listApiRegistry(payload: ListApiRegistryDto): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    isActive,
    createdBy,
    updatedBy,
    iRegistryId,
    searchTerm,
    gProductId,
    apiStatusId,
    gSubProductId,
    dropdown = false,
  } = payload;

  const filters = {
    isActive,
    createdBy,
    updatedBy,
    iRegistryId,
    gProductId,
    apiStatusId,
    gSubProductId,
  };

  const result = await this.apiRegistryService.listApiRegistry({
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });

  return {
    items: result.items,
    total: result.total,
    currentPage: result.page,
    totalPages: result.totalPages,
  };
}

}
