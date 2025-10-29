import { Controller } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';
import { Prisma } from '@prisma/client-api-engine';

@Controller('api-engine-key-value-store')
export class ApiEngineKeyValueStoreController {
  constructor(private readonly apiEngineKeyValueStoreService: ApiEngineKeyValueStoreService) { }

  @GrpcMethod('ApiEngineService', 'createApiEngineKeyValueStore')
  async createApiEngineKeyValueStore(data: any) {

    let parsedMetadata: Record<string, any> = {};
    if (typeof data.metadata === 'string') {
      parsedMetadata = JSON.parse(data.metadata);
    } else {
      parsedMetadata = data.metadata ?? {};
    } const newStore = await this.apiEngineKeyValueStoreService.createApiEngineKeyValueStore({
      ...data,
      metadata: parsedMetadata,
    });
    return {
      ...newStore,
      metadata: JSON.stringify(newStore.metadata ?? {}),
    };
  }


  @GrpcMethod('ApiEngineService', 'GetApiEngineKeyValueStore')
  async getApiEngineKeyValueStore({ id }: { id: string }) {
    const category = await this.apiEngineKeyValueStoreService.getApiEngineKeyValueStore(id);
    return category;
  }

  @GrpcMethod('ApiEngineService', 'ListApiEngineKeyValueStore')
  async listApiEngineKeyValueStore(payload: ListApiEngineKeyValueStoreDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive,
      deleted,
      categoryId,
      parentKeyId,
      keyName,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      parent,

    } = payload;
    const filters = {
      isActive,
      deleted,
      categoryId,
      parentKeyId,
      keyName,
      createdBy,
      updatedBy,
    };

    const result = await this.apiEngineKeyValueStoreService.listApiEngineKeyValueStore(
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
      parent,
    );
    return {
      items: result.items,
      total: result.total,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    };
  }

 @GrpcMethod('ApiEngineService', 'UpdateApiEngineKeyValueStore')
async updateApiEngineKeyValueStore(data: { id: string } & UpdateApiEngineKeyValueStoreDto) {
  const { id, ...dto } = data;

  let parsedMetadata: any = {};

  if (typeof dto.metadata === 'string') {
    try {
      parsedMetadata = JSON.parse(dto.metadata);
    } catch {
      parsedMetadata = {};
    }
  } else {
    parsedMetadata = dto.metadata ?? {};
  }

  const updated = await this.apiEngineKeyValueStoreService.updateApiEngineKeyValueStore(id, {
    ...dto,
    metadata: parsedMetadata,
  });

  return {
    ...updated,
    metadata: JSON.stringify(updated.metadata ?? {}),
  };
}


  @GrpcMethod('ApiEngineService', 'DeleteApiEngineKeyValueStore')
  async deleteApiEngineKeyValueStore(data: { ids: string[] }) {
    await this.apiEngineKeyValueStoreService.deleteApiEngineKeyValueStore(data.ids); return {};
  }


}
