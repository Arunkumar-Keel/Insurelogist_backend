import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { KeyValueStoreService } from './key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateKeyValueStoreDto, ListKeyValueStore, UpdateKeyValueStoreDto } from './dto/key-value-store.dto';

@Controller('key-value-store')
export class KeyValueStoreController {
  constructor(private readonly keyValueStoreService: KeyValueStoreService) {}

 @GrpcMethod('InsurelogistService', 'createKeyValueStore')
   async createKeyValueStore(data: CreateKeyValueStoreDto& { meta?: any }) {
     return this.keyValueStoreService.createKeyValueStore(data);
   }
 
  
   @GrpcMethod('InsurelogistService', 'GetKeyValueStore')
   async getKeyValueStore(data: { id: string ;meta?: any}) {
     const category = await this.keyValueStoreService.getKeyValueStore(data.id,data.meta);
     return category;
   }
 @GrpcMethod('InsurelogistService', 'ListKeyValueStore')
async listKeyValueStore(payload:ListKeyValueStore): Promise<{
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
    code,

  } = payload; 
  const filters = {
    isActive,
    deleted,
    categoryId,
    parentKeyId,
    keyName,
    code,
    createdBy,
    updatedBy,
  };

  const result = await this.keyValueStoreService.listKeyValueStoreAll(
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

 
 
   @GrpcMethod('InsurelogistService', 'UpdateKeyValueStore')
   async updateKeyValueStore(data: { id: string;meta?: any } & UpdateKeyValueStoreDto) {
    const { id,meta, ...dto } = data;
     return this.keyValueStoreService.updateKeyValueStore(id, dto,meta);
   }
   @GrpcMethod('InsurelogistService', 'DeleteKeyValueStore')
   async deleteKeyValueStore(data: {  ids: string[],meta?: any }) {
    await  this.keyValueStoreService.deleteKeyValueStore(data.ids,data.meta); return {};
   }
  
}
