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
  return { addon }; 
}

  @GrpcMethod('MasterManagementService', 'ListGeneralAddons')
  async listGeneralAddons({
    page,
    limit,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
      const result = await this.generalAddonsService.listGeneralAddons(page, limit, {

    
      active,
      createdBy,
      updatedBy,
      deleted,
    });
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