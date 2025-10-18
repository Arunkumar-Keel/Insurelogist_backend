import { Controller } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, UpdateKeyValueStoreDto } from './dto/motor-key-value-store.dto';

@Controller('motor-key-value-store')
export class MotorKeyValueStoreController {
  constructor(private readonly motorKeyValueStoreService: MotorKeyValueStoreService) {}

  @GrpcMethod('MasterManagementService', 'CreateKeyValueStore')
   async createKeyValueStore(data: CreateKeyValueStoreDto) {
   return this.motorKeyValueStoreService.createKeyValueStore(data);
     
   }
 
 
   @GrpcMethod('MasterManagementService', 'GetKeyValueStore')
   async getKeyValueStore({ id }: { id: string }) {
     const category = await this.motorKeyValueStoreService.getKeyValueStore(id);
     return category;
   }
 @GrpcMethod('MasterManagementService', 'ListKeyValueStorePaginated')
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

  const result = await this.motorKeyValueStoreService.listKeyValueStorePaginated(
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

   @GrpcMethod('MasterManagementService', 'UpdateKeyValueStore')
   async updateKeyValueStore(data: { id: string } & UpdateKeyValueStoreDto) {
     const { id, ...dto } = data;
    const result = await this.motorKeyValueStoreService.updateKeyValueStore(id, dto);
    return result;   }
   @GrpcMethod('MasterManagementService', 'DeleteKeyValueStore')
   async deletekeyValueStore(data: {  ids: string[]  }) {
    await  this.motorKeyValueStoreService.deletekeyValueStore(data.ids); return {};
   }
 
   @GrpcMethod('MasterManagementService', 'KeyValueStoreSearch')
   async keyValueStoreSearch({
     page,
     limit,
     search,
   }: {
     page: number;
     limit: number;
     search?: string;
   }) {
     return this.motorKeyValueStoreService.keyValueStoreSearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
 
   
 
 
}
