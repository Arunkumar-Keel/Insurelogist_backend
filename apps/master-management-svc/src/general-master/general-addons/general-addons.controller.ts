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

  @GrpcMethod('MasterManagementService', 'ListGeneralAddonsAll')
  async listGeneralAddonsAll(_: {}) {
    return this.generalAddonsService.listGeneralAddonsAll();
  }

@GrpcMethod('MasterManagementService', 'GetGeneralAddons')
async getGeneralAddons({ id }: { id: string }) {
  const addon = await this.generalAddonsService.getGeneralAddons(id);
    console.log('GRPC - Raw addon data:', JSON.stringify(addon, null, 2)); 

  return { addon }; 
}

 @GrpcMethod('MasterManagementService', 'ListGeneralAddons')
async listGeneralAddons({
  page,
  limit,
  active,
  productId,
  policyTypeId,
  categoryId,
  createdBy,
  updatedBy,
  deleted,
  name,
  description,
  autoApply,
  mandatory,
  sort
}: {
  page: number;
  limit: number;
  productId?: string;
  policyTypeId?: string;
  categoryId?: string;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  name?: string;
  description?: string;
  autoApply?: boolean;
  mandatory?: boolean;
  sort?: number;
}) {
  
  const result = await this.generalAddonsService.listGeneralAddons(
    page, 
    limit, 
    {
      productId,
      policyTypeId,
      categoryId,
      active,
      createdBy,
      updatedBy,
      deleted,
      name,
      description,
      autoApply,
      mandatory
    },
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
  deleteGeneralAddons(data: { id: string }) {
    this.generalAddonsService.deleteGeneralAddons(data.id); return {};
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