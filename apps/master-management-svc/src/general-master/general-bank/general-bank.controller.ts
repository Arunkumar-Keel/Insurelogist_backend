import { Controller } from '@nestjs/common';
import { GeneralBankService } from './general-bank.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';

@Controller('general-bank')
export class GeneralBankController {
  constructor(private readonly generalBankService: GeneralBankService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralBank')
  async createGeneralBank(data: CreateGeneralBankDto & { meta?: any }) {
    const bank = (await this.generalBankService.createGeneralBank(data)) as any;

    return {
      id: bank.id,
      name: bank.name,
      logo: bank.logo ?? '',
      isActive: bank.isActive,
      createdAt: bank.createdAt.toISOString(),
      updatedAt: bank.updatedAt.toISOString(),
    };
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralBank')
  async getGeneralBank(data: { id: string;meta?: any }) {
    const { id, meta } = data;
    return this.generalBankService.getGeneralBank(id,meta);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralBank')
  async updateGeneralBank(data: { id: string; meta?: any } & UpdateGeneralBankDto) {
    const { id, meta, ...dto } = data;
    return this.generalBankService.updateBank(id, dto, meta);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralBank')
  async listGeneralBank(data: { page: number; limit: number; filters?: Record<string, string>; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};
    console.log(data.filters,"hjnjnj")
    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.active !== undefined ? filterMap.active === 'true' : undefined,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };
    console.log(servicePayload,"service")
    const result = await this.generalBankService.listGeneralBank(servicePayload);

    return {
      items: result.items,
      totalItems: result.totalItems,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
    };
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralBank')
  async deleteGeneralBank(data: { ids: string[],meta?: any }) {
    await this.generalBankService.deleteGeneralBank(data.ids,data.meta);
    return {};
  }
}