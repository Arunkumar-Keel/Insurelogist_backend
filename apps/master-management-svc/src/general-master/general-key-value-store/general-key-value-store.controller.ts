import { Controller} from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralKeyValueStoreDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';

@Controller('general-key-value-store')
export class GeneralKeyValueStoreController {
  constructor(private readonly generalKeyValueStoreService: GeneralKeyValueStoreService) {}

   @GrpcMethod('MasterManagementService', 'CreateGeneralKeyValueStore')
   async createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto) {
     return this.generalKeyValueStoreService.createGeneralKeyValueStore(data);
   }
 
   @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueStore')
   async listGeneralKeyValueStore(_: {}) {
     return this.generalKeyValueStoreService.listGeneralKeyValueStore();
   }
 
   @GrpcMethod('MasterManagementService', 'GetGeneralKeyValueStore')
   async getGeneralKeyValueStore({ id }: { id: string }) {
     const category = await this.generalKeyValueStoreService.getGeneralKeyValueStore(id);
     return category;
   }
   @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueStoreAll')
   async listGeneralKeyValueStoreAll({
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
     return this.generalKeyValueStoreService.listGeneralKeyValueStoreAll(page || 1, limit || 10, {
       categoryId,
       keyName,
       active,
       createdBy,
       updatedBy,
       deleted,
     });
   }
 
 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralKeyValueStore')
   async updateGeneralKeyValueStore(data: { id: string } & UpdateGeneralKeyValueStoreDto) {
     const { id, ...dto } = data;
     return this.generalKeyValueStoreService.updateGeneralKeyValueStore(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteGeneralKeyValueStore')
   deleteGeneralKeyValueStore(data: { id: string }) {
     this.generalKeyValueStoreService.deleteGeneralKeyValueStore(data.id); return {};
   }
 
   @GrpcMethod('MasterManagementService', 'GeneralKeyValueStoreSearch')
   async GeneralkeyValueStoreSearch({
     page,
     limit,
     search,
   }: {
     page: number;
     limit: number;
     search?: string;
   }) {
     return this.generalKeyValueStoreService.GeneralkeyValueStoreSearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
 
}
