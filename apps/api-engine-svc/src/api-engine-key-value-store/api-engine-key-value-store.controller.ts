import { Controller } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';

@Controller('api-engine-key-value-store')
export class ApiEngineKeyValueStoreController {
  constructor(private readonly apiEngineKeyValueStoreService: ApiEngineKeyValueStoreService) { }

  @GrpcMethod('ApiEngineService', 'createApiEngineKeyValueStore')
async createApiEngineKeyValueStore(data: any & { meta?: any }) {
  const parsedData = {
    ...data,
    metadata: data.metadata ? JSON.parse(data.metadata) : {},
    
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
 async getApiEngineKeyValueStoreGrpc(data: { id: string;meta?: any }) {
  const store = await this.apiEngineKeyValueStoreService.getApiEngineKeyValueStore(data.id,data.meta);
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
    const items = result.items.map((item) => ({
    ...item,
    metadata: JSON.stringify(item.metadata ),
  }));
    return {
      items: items,
      total: result.total,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    };
  }

 @GrpcMethod('ApiEngineService', 'UpdateApiEngineKeyValueStore')
async updateApiEngineKeyValueStore(data: { id: string;meta?:any } & UpdateApiEngineKeyValueStoreDto) {
  const { id,meta, ...dto } = data;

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
  },meta);

  return {
    ...updated,
    metadata: JSON.stringify(updated.metadata ?? {}),
  };
}


  @GrpcMethod('ApiEngineService', 'DeleteApiEngineKeyValueStore')
  async deleteApiEngineKeyValueStore(data: { ids: string[],meta?: any }) {
    await this.apiEngineKeyValueStoreService.deleteApiEngineKeyValueStore(data.ids,data.meta); return {};
  }


}
