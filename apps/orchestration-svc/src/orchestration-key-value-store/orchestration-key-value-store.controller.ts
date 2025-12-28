import { Controller } from '@nestjs/common';
import { OrchestrationKeyValueStoreService } from './orchestration-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListOrchestrationKeyValueStoreDto, UpdateOrchestrationKeyValueStoreDto } from './dto/key-value-store.dto';

@Controller('orchestration-key-value-store')
export class OrchestrationKeyValueStoreController {
  constructor(private readonly orchestrationKeyValueStoreService: OrchestrationKeyValueStoreService) { }

  @GrpcMethod('OrchestrationService', 'createOrchestrationKeyValueStore')
async createOrchestrationKeyValueStore(data: any & { meta?: any }) {
  const parsedData = {
    ...data,
    metadata: data.metadata ? JSON.parse(data.metadata) : {},
    
  };


  const newStore = await this.orchestrationKeyValueStoreService.createOrchestrationKeyValueStore(parsedData);
  
  const response = {
    ...newStore,
    metadata: JSON.stringify(newStore.metadata), 
    active: newStore.isActive 
  };
  
  return response;
}


  @GrpcMethod('OrchestrationService', 'GetOrchestrationKeyValueStore')
 async getOrchestrationKeyValueStore(data: { id: string;meta?: any }) {
  const store = await this.orchestrationKeyValueStoreService.getOrchestrationKeyValueStore(data.id,data.meta);
  
  return {
    ...store,
    metadata: JSON.stringify(store.metadata), 
  };
}

 

  @GrpcMethod('OrchestrationService', 'ListOrchestrationKeyValueStore')
  async listOrchestrationKeyValueStore(payload: ListOrchestrationKeyValueStoreDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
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

    const result = await this.orchestrationKeyValueStoreService.listOrchestrationKeyValueStore(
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

 @GrpcMethod('OrchestrationService', 'UpdateOrchestrationKeyValueStore')
async updateOrchestrationKeyValueStore(data: { id: string;meta?:any } & UpdateOrchestrationKeyValueStoreDto) {
  const { id,meta, ...dto } = data;

  let parsedMetadata: any ;

 
    parsedMetadata = dto.metadata ;
  

  const updated = await this.orchestrationKeyValueStoreService.updateOrchestrationKeyValueStore(id, {
    ...dto,
    metadata: parsedMetadata,
  },meta);

  return {
    ...updated,
    metadata: JSON.stringify(updated.metadata ?? {}),
  };
}


  @GrpcMethod('OrchestrationService', 'DeleteOrchestrationKeyValueStore')
  async deleteOrchestrationKeyValueStore(data: { ids: string[],meta?: any }) {
    await this.orchestrationKeyValueStoreService.deleteOrchestrationKeyValueStore(data.ids,data.meta); return {};
  }

}
