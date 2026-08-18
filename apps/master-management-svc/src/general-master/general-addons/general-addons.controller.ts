import { Controller } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateAddonsDto, ListAddonsDto, UpdateAddonsDto } from './dto/general-addon.dto';

@Controller('general-addons')
export class GeneralAddonsController {
  constructor(private readonly generalAddonsService: GeneralAddonsService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralAddons')
  async createGeneralAddons(data: CreateAddonsDto & { meta?: any }) {
    const addon = await this.generalAddonsService.createGeneralAddons(data);
    return { addon }
  }



  @GrpcMethod('MasterManagementService', 'GetGeneralAddons')
  async getGeneralAddons(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const addon = await this.generalAddonsService.getGeneralAddons(id, meta);
    return { addon };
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
      dropdown = false,
      motorCategoryId,
      isGeneral,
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
      motorCategoryId,
      isGeneral,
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
  async updateGeneralAddons(data: { id: string, meta?: any } & UpdateAddonsDto) {
    const { id, meta, ...dto } = data;
    const addon = await this.generalAddonsService.updateGeneralAddons(id, dto, meta);
    return { addon }
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralAddons')
  async deleteGeneralAddons(data: { ids: string[], meta?: any }) {
    await this.generalAddonsService.deleteGeneralAddons(data.ids, data.meta); return {};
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