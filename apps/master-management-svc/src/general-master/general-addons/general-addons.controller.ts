import { Controller } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateAddonsDto, ListAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';

@Controller('general-addons')
export class GeneralAddonsController {
  constructor(private readonly generalAddonsService: GeneralAddonsService) {}

   @GrpcMethod('MasterManagementService', 'CreateGeneralAddons')
  async createGeneralAddons(data: CreateAddonsDto) {
   const addon= await  this.generalAddonsService.createGeneralAddons(data);
   return {addon}
  }

 

@GrpcMethod('MasterManagementService', 'GetGeneralAddons')
async getGeneralAddons({ id }: { id: string }) {
  const addon = await this.generalAddonsService.getGeneralAddons(id);

  return  {addon} ; 
}

 @GrpcMethod('MasterManagementService', 'ListGeneralAddons')
async listGeneralAddons(data: ListAddonsDto): Promise<{
 items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const { 
    page = 1, 
    limit = 10, 
    isActive, 
    productId, 
    createdBy, 
    updatedBy, 
    deleted,
    name,
    description,
    autoApply,
    mandatory,
    policyTypeId,
    categoryId,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false
  } = data; 
 const filters = {
    isActive,
    productId,
    createdBy,
    updatedBy,
    deleted,
    name,
    description,
    autoApply,
    mandatory,
    policyTypeId,
    categoryId,
  };
  const result = await this.generalAddonsService.listGeneralAddons(
    page, 
    limit, 
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown
  );

  
  return {
    items: result.items || [],
    total: result.total || 0,
    currentPage: result.currentPage || page,
    totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
  };
}


  @GrpcMethod('MasterManagementService', 'UpdateGeneralAddons')
  async updateGeneralAddons(data: { id: string } & UpdateAddonsDto) {
    const { id, ...dto } = data;
    const addon=await this.generalAddonsService.updateGeneralAddons(id, dto);
    return {addon}
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralAddons')
 async deleteGeneralAddons(data: {ids: string[] }) {
   await  this.generalAddonsService.deleteGeneralAddons(data.ids); return {};
  }

//   @GrpcMethod('MasterManagementService', 'SearchGeneralAddons')
//   async GeneralAddonsSearch({
//     page,
//     limit,
//     search,
//   }: {
//     page: number;
//     limit: number;
//     search?: string;
//   }) {
//     return this.generalAddonsService.GeneralAddonsSearch({
//       page: page || 1,
//       limit: limit || 10,
//       search,
//     });
//   }
}