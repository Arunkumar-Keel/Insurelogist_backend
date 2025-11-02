import { Controller} from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralKeyValueStoreDto,ListGeneralKeyValueStoreAllDto,UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';

@Controller('general-key-value-store')
export class GeneralKeyValueStoreController {
  constructor(private readonly generalKeyValueStoreService: GeneralKeyValueStoreService) {}

   @GrpcMethod('MasterManagementService', 'CreateGeneralKeyValueStore')
   async createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto) {
     return this.generalKeyValueStoreService.createGeneralKeyValueStore(data);
   }
 
  
   @GrpcMethod('MasterManagementService', 'GetGeneralKeyValueStore')
   async getGeneralKeyValueStore({ id }: { id: string }) {
     const category = await this.generalKeyValueStoreService.getGeneralKeyValueStore(id);
     return category;
   }
 @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueStoreAll')
async listGeneralKeyValueStoreAll(payload:ListGeneralKeyValueStoreAllDto): Promise<{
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

  const result = await this.generalKeyValueStoreService.listGeneralKeyValueStoreAll(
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

 
 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralKeyValueStore')
   async updateGeneralKeyValueStore(data: { id: string } & UpdateGeneralKeyValueStoreDto) {
     const { id, ...dto } = data;
     return this.generalKeyValueStoreService.updateGeneralKeyValueStore(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteGeneralKeyValueStore')
   async deleteGeneralKeyValueStore(data: {  ids: string[] }) {
    await  this.generalKeyValueStoreService.deleteGeneralKeyValueStore(data.ids); return {};
   }
 
//    @GrpcMethod('MasterManagementService', 'GeneralKeyValueStoreSearch')
//    async GeneralkeyValueStoreSearch({
//      page,
//      limit,
//      search,
//    }: {
//      page: number;
//      limit: number;
//      search?: string;
//    }) {
//      return this.generalKeyValueStoreService.GeneralkeyValueStoreSearch({
//        page: page || 1,
//        limit: limit || 10,
//        search,
//      });
//    }
 
}
