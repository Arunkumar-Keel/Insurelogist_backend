import { Controller } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';

@Controller('general-addons')
export class GeneralAddonsController {
  constructor(private readonly generalAddonsService: GeneralAddonsService) {}

   @GrpcMethod('MasterManagementService', 'CreateGeneralAddons')
  async createGeneralAddons(data: CreateAddonsDto) {
    return this.generalAddonsService.createGeneralAddons(data);
  }

 

@GrpcMethod('MasterManagementService', 'GetGeneralAddons')
async getGeneralAddons({ id }: { id: string }) {
  const addon = await this.generalAddonsService.getGeneralAddons(id);

  return  addon ; 
}
 @GrpcMethod('MasterManagementService', 'GetAddonIplId')
async getAddonIplId(data: { iplAddonId: string }) {
  try {
    const addon = await this.generalAddonsService.getAddonIplId(data.iplAddonId);
    return addon;
  } catch (error) {
    console.error('Error in GetAddonIplId:', error);
    throw error;
  }
}

 @GrpcMethod('MasterManagementService', 'ListGeneralAddons')
async listGeneralAddons(data: {
  page?: number; 
  limit?: number;
  active?: boolean;
  productId?: string;
  policyTypeId?: string;
  categoryId?:string;
 createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  name?: string;
  description?: string;
  autoApply?: boolean;
  mandatory?: boolean;
searchTerm?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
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
    active,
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
    return this.generalAddonsService.updateGeneralAddons(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralAddons')
 async deleteGeneralAddons(data: {ids: string[] }) {
   await  this.generalAddonsService.deleteGeneralAddons(data.ids); return {};
  }

  @GrpcMethod('MasterManagementService', 'SearchGeneralAddons')
  async GeneralAddonsSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.generalAddonsService.GeneralAddonsSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }
}