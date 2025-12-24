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
  async getApiEngineKeyValueStore(data: { id: string; meta?: any }) {
    const store = await this.apiEngineKeyValueStoreService.getApiEngineKeyValueStore(data.id, data.meta);
    if (!store) {
      return null;
    }
    return {
      ...store,
      metadata: JSON.stringify(store.metadata),
    };
  }

  @GrpcMethod('ApiEngineService', 'GetApiEngineKeyValueStoreKeyName')
  async getApiEngineKeyValueStoreKeyName(data: { keyName: string; }) {
    const store = await this.apiEngineKeyValueStoreService.getApiEngineKeyValueStoreKeyName(data.keyName) as any[];

    if (!store || store.length === 0) return { items: [] };

    const formatted = store.map((item) => ({
      ...item,
    }));
    return { items: formatted };
  }

  @GrpcMethod('ApiEngineService', 'ListApiEngineKeyValueStore')
  async listApiEngineKeyValueStore(payload: ListApiEngineKeyValueStoreDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 0,
      limit = 0,
      isActive,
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
      code,
      storeCode,

    } = payload;
    const filters = {
      isActive,
      categoryId,
      parentKeyId,
      keyName,
      code,
      storeCode,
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
      metadata: JSON.stringify(item.metadata),
    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    };
  }

  @GrpcMethod('ApiEngineService', 'UpdateApiEngineKeyValueStore')
  async updateApiEngineKeyValueStore(data: { id: string; meta?: any } & UpdateApiEngineKeyValueStoreDto) {
    const { id, meta, ...dto } = data;

    let parsedMetadata: any;


    parsedMetadata = dto.metadata;


    const updated = await this.apiEngineKeyValueStoreService.updateApiEngineKeyValueStore(id, {
      ...dto,
      metadata: parsedMetadata,
    }, meta);

    return {
      ...updated,
      metadata: JSON.stringify(updated.metadata ?? {}),
    };
  }


  @GrpcMethod('ApiEngineService', 'DeleteApiEngineKeyValueStore')
  async deleteApiEngineKeyValueStore(data: { ids: string[], meta?: any }) {
    await this.apiEngineKeyValueStoreService.deleteApiEngineKeyValueStore(data.ids, data.meta); return {};
  }

}
