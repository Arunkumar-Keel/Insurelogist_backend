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
   async listKeyValueStoreAll({
     page,
     limit,
     categoryId,
     keyName,
     active,
     createdBy,
     updatedBy,
     deleted,
   }: {
     page: number;
     limit: number;
     categoryId?: string;
     keyName?: string;
     active?: boolean;
     createdBy?: string;
     updatedBy?: string;
     deleted?: boolean;
   }) {
     return this.motorKeyValueStoreService.listKeyValueStoreAll(page || 1, limit || 10, {
       categoryId,
       keyName,
       active,
       createdBy,
       updatedBy,
       deleted,
     });
   }
 
 
   @GrpcMethod('MasterManagementService', 'UpdateKeyValueStore')
   async updateKeyValueStore(data: { id: string } & UpdateKeyValueStoreDto) {
     const { id, ...dto } = data;
     return this.motorKeyValueStoreService.updateKeyValueStore(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteKeyValueStore')
   deletekeyValueStore(data: { id: string }) {
     this.motorKeyValueStoreService.deletekeyValueStore(data.id); return {};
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
