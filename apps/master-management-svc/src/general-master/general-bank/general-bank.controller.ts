import { Controller } from '@nestjs/common';
import { GeneralBankService } from './general-bank.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dto/general-bank.dto';

@Controller('general-bank')
export class GeneralBankController {
  constructor(private readonly generalBankService: GeneralBankService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralBank')
  async CreateGeneralBank(data: CreateGeneralBankDto) {
    return this.generalBankService.createGeneralBank(data);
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
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };
    const { items, totalItems } = await this.generalBankService.listGeneralBank(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralBank')
  async deleteGeneralBank(data: { ids: string[] }) {
    await this.generalBankService.deleteGeneralBank(data.ids);
    return {};
  }
}
