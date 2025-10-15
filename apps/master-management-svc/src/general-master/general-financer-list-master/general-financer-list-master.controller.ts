import { Controller } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dto/general-financer-list-master.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('general-financer-list-master')
export class GeneralFinancerListMasterController {
  constructor(private readonly generalFinancerListMasterService: GeneralFinancerListMasterService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralFinancerListMaster')
   async createGeneralFinancerListMaster(data: CreateGeneralFinancerListDto) {
     return this.generalFinancerListMasterService.createGeneralFinancerListMaster(data);
   }
 
   @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMasterAll')
   async listGeneralFinancerListMasterAll(_: {}) {
     return this.generalFinancerListMasterService.listGeneralFinancerListMasterAll();
   }
 
  @GrpcMethod('MasterManagementService', 'GetGeneralFinancerListMaster')
 async getGeneralFinancerListMaster({ id }: { id: string }) {
   const financer = await this.generalFinancerListMasterService.getGeneralFinancerListMaster(id);
   return { financer };
 }
 
  @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMaster')
async listGeneralFinancerListMaster(payload: {
  page?: number;
  limit?: number;
  name?: string;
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
    name,
    createdBy,
    updatedBy,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false
  } = payload; 

  const filters = {
    active,
    deleted,
    name,
    createdBy,
    updatedBy,
  };

  const result = await this.generalFinancerListMasterService.listGeneralFinancerListMaster(
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown
  );

  return {
    items: result.items,
    total: result.totalItems, 
    currentPage: result.currentPage,
    totalPages: result.totalPages,
  };
}

 
 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralFinancerListMaster')
   async updateGeneralFinancerListMaster(data: { id: string } & UpdateGeneralFinancerListDto) {
     const { id, ...dto } = data;
     return this.generalFinancerListMasterService.updateGeneralFinancerListMaster(id, dto);
   }
   @GrpcMethod('MasterManagementService', 'DeleteGeneralFinancerListMaster')
   async deleteGeneralFinancerListMaster(data: {  ids: string[] }) {
    await this.generalFinancerListMasterService.deleteGeneralFinancerListMaster(data.ids); return {};
   }
 
   @GrpcMethod('MasterManagementService', 'SearchGeneralFinancerListMaster')
   async GeneralFinancerListMasterSearch({
     page,
     limit,
     search,
   }: {
     page: number;
     limit: number;
     search?: string;
   }) {
     return this.generalFinancerListMasterService.GeneralFinancerListMasterSearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
}
