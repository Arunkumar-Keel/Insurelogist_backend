import { Controller } from '@nestjs/common';
import { HealthKeyValueStoreService } from './health-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, UpdateKeyValueStoreDto } from './dto/health-key-value-store.dto';

@Controller('health-key-value-store')
export class HealthKeyValueStoreController {
  constructor(private readonly healthKeyValueStoreService: HealthKeyValueStoreService) {}

  @GrpcMethod('MasterManagementService', 'CreateHealthKeyValueStore')
   async createKeyValueStore(data: CreateKeyValueStoreDto& { meta?: any }) {
   return this.healthKeyValueStoreService.createKeyValueStore(data);
     
   }
 
 
   @GrpcMethod('MasterManagementService', 'GetKeyHealthValueStore')
   async getKeyValueStore(data: { id: string ;meta?: any}) {
     const category = await this.healthKeyValueStoreService.getKeyValueStore(data.id,data.meta);
     return category;
   }
 @GrpcMethod('MasterManagementService', 'ListKeyHealthValueStorePaginated')
async listKeyValueStorePaginated(payload: ListKeyValueStoreDto): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const {
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
    ...filters
  } = payload;

  const result = await this.healthKeyValueStoreService.listKeyValueStorePaginated(
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
    filters.parent,
  );
  return {
    items: result.items,
    total: result.total,
    currentPage: result.currentPage,
    totalPages: result.totalPages,
  };
}

   @GrpcMethod('MasterManagementService', 'UpdateHealthKeyValueStore')
   async updateKeyValueStore(data: { id: string;meta?: any } & UpdateKeyValueStoreDto) {
    const { id,meta, ...dto } = data;
   return await this.healthKeyValueStoreService.updateKeyValueStore(id, dto,meta);
    
    }
   @GrpcMethod('MasterManagementService', 'DeleteHealthKeyValueStore')
   async deletekeyValueStore(data: {  ids: string[],meta?: any  }) {
    return await  this.healthKeyValueStoreService.deletekeyValueStore(data.ids,data.meta); return {};
   }
 
  //  @GrpcMethod('MasterManagementService', 'KeyValueStoreSearch')
  //  async keyValueStoreSearch({
  //    page,
  //    limit,
  //    search,
  //  }: {
  //    page: number;
  //    limit: number;
  //    search?: string;
  //  }) {
  //    return this.healthKeyValueStoreService.keyValueStoreSearch({
  //      page: page || 1,
  //      limit: limit || 10,
  //      search,
  //    });
  //  }
 
   
 
 
}
