import { Controller } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';

@Controller('api-engine-key-value-store')
export class ApiEngineKeyValueStoreController {
  constructor(private readonly apiEngineKeyValueStoreService: ApiEngineKeyValueStoreService) { }

  @GrpcMethod('ApiEngineService', 'createApiEngineKeyValueStore')
async createApiEngineKeyValueStore(data: any) {
  const parsedData = {
    ...data,
    metadata: data.metadata ? JSON.parse(data.metadata) : {},
    isActive: data.active 
  };


  const newStore = await this.apiEngineKeyValueStoreService.createApiEngineKeyValueStore(parsedData);
  
  const response = {
    ...newStore,
    metadata: JSON.stringify(newStore.metadata), 
    active: newStore.isActive 
  };
  
  return response;
}


  @GrpcMethod('ApiEngineService', 'GetApiEngineKeyValueStore')
 async getApiEngineKeyValueStoreGrpc({ id }: { id: string }) {
  const store = await this.apiEngineKeyValueStoreService.getApiEngineKeyValueStore(id);
  if (!store) {
    return null;
  }
  return {
    ...store,
    metadata: JSON.stringify(store.metadata), 
  };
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
