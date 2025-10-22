import { Controller } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueStoreDto, UpdateKeyValueStoreDto } from '../dtos/motor-key-value-store';

@Controller('motor-key-value-store')
export class MotorKeyValueStoreController {
  constructor(private readonly motorKeyValueStoreService: MotorKeyValueStoreService) {}

  @GrpcMethod('MasterManagementService', 'CreateKeyValueStore')
   async createKeyValueStore(data: CreateKeyValueStoreDto) {
     return this.motorKeyValueStoreService.createKeyValueStore(data);
   }
 
   @GrpcMethod('MasterManagementService', 'ListKeyValueStore')
   async listKeyValueStore(_: {}) {
     return this.motorKeyValueStoreService.listKeyValueStore();
   }
 
   @GrpcMethod('MasterManagementService', 'GetKeyValueStore')
   async getKeyValueStore({ id }: { id: string }) {
     const category = await this.motorKeyValueStoreService.getKeyValueStore(id);
     return category;
   }
 @GrpcMethod('MasterManagementService', 'ListKeyValueStorePaginated')
async listKeyValueStorePaginated( payload:{page?: number;
  limit?: number;
  categoryId?: string;
  parentKeyId?:string;
  parent?:boolean;
  keyName?:string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
  updatedBy?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const { 
    page = 1, 
    limit = 10, 
    active, 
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
    active,
    deleted,
    categoryId,
    parentKeyId,
    keyName,
    parent,
    createdBy,
    updatedBy,
  };

  const result = await this.motorKeyValueStoreService.listKeyValueStorePaginated(
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
    parent,
  );

  // Return ALL required fields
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
     return this.motorKeyValueStoreService.updateKeyValueStore(id, dto);
   }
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
