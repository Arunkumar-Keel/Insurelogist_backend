import { Controller } from '@nestjs/common';
import { GeneralInsurerService } from './general-insurer.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerDto, UpdateInsurerDto } from './dto/general-insurer.dto';

@Controller('general-insurer')
export class GeneralInsurerController {
  constructor(private readonly generalInsurerService: GeneralInsurerService) {}

  @GrpcMethod('MasterManagementService', 'CreateInsurer')
  async createInsurerMaster(data: CreateInsurerDto & { meta?: any }) {
    const insurer = (await this.generalInsurerService.createInsurerMaster(data)) as any;

    return {
      id: insurer.id,
      companyName: insurer.companyName,
      companyCode: insurer.companyCode,
      companyType: insurer.companyType,
      logo: insurer.logo ?? '',
      websiteUrl: insurer.websiteUrl,
      sortOrder: insurer.sortOrder,
      isActive: insurer.isActive,
      createdAt: insurer.createdAt.toISOString(),
      updatedAt: insurer.updatedAt.toISOString(),
    };
  }

  @GrpcMethod('MasterManagementService', 'GetInsurer')
  async getInsurerMaster(data: { id: string; meta?: any }) {
    const { id, meta } = data;
    return this.generalInsurerService.getInsurerMaster(id, meta);
  }

  @GrpcMethod('MasterManagementService', 'UpdateInsurer')
  async updateInsurerMaster(data: { id: string; meta?: any } & UpdateInsurerDto) {
    const { id, meta, ...dto } = data;
    return this.generalInsurerService.updateInsurerMaster(id, dto, meta);
  }

  @GrpcMethod('MasterManagementService', 'ListInsurers')
  async listInsurerMaster(data: { page: number; limit: number; filters?: Record<string, string> }) {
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
      isDeleted: filterMap.isDeleted ? filterMap.isDeleted === 'true' : false,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      isMotor: filterMap.isMotor !== undefined ? filterMap.isMotor === 'true' : undefined,
      isHealth: filterMap.isHealth !== undefined ? filterMap.isHealth === 'true' : undefined,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const result = await this.generalInsurerService.listInsurerMaster(servicePayload);

    return {
      items: result.items,
      totalItems: result.totalItems,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
    };
  }

  @GrpcMethod('MasterManagementService', 'DeleteInsurer')
  async deleteInsurerMaster(data: { ids: string[]; meta?: any }) {
    await this.generalInsurerService.deleteInsurerMaster(data.ids, data.meta);
    return {};
  }
}