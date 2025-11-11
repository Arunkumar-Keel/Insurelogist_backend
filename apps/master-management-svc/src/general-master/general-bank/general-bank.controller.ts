import { Controller } from '@nestjs/common';
import { GeneralBankService } from './general-bank.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';

@Controller('general-bank')
export class GeneralBankController {
  constructor(private readonly generalBankService: GeneralBankService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralBank')
  async createGeneralBank(data: CreateGeneralBankDto) {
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
  async getGeneralBank(data: { id: string }) {
    return this.generalBankService.getGeneralBank(data.id);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralBank')
  async updateGeneralBank(data: { id: string } & UpdateGeneralBankDto) {
    return this.generalBankService.updateBank(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralBank')
  async listGeneralBank(data: { page: number; limit: number; filters?: Record<string, string>; }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const filterMap = data.filters || {};
    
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
    
    const result = await this.generalBankService.listGeneralBank(servicePayload);

    return {
      items: result.items,
      totalItems: result.totalItems,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
    };
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralBank')
  async deleteGeneralBank(data: { ids: string[] }) {
    await this.generalBankService.deleteGeneralBank(data.ids);
    return {};
  }
}