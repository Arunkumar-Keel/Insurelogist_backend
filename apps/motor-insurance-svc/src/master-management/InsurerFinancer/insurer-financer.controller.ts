import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerFinancerService } from './insurer-financer.service';
import {
  CreateInsurerFinancerDto,
  UpdateInsurerFinancerDto,
} from '../model/dtos/insurer-financer.dto';

@Controller()
export class InsurerFinancerController {
  constructor(private readonly financerService: InsurerFinancerService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsFinancer')
  async createFinancer(data: CreateInsurerFinancerDto) {
    return this.financerService.createFinancer(data);
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsFinancer')
  async getFinancer(data: { id: string }) {
    return this.financerService.getFinancer(data.id);
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsFinancer')
  async updateFinancer(data: { id: string } & UpdateInsurerFinancerDto) {
    return this.financerService.updateFinancer(data);
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsFinancer')
  async listFinancers(data: { page: number; limit: number ; filters?: Record<string, string>;}) {
    const page = data.page || 1;
    const limit = data.limit || 10;

        const filterMap = data.filters || {};
      const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      active: filterMap.active !== undefined ? filterMap.active === 'true' : undefined,
      deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };

    const { items, totalItems } = await this.financerService.listFinancers(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsFinancer')
  async deleteFinancer(data: { id: string }) {
    await this.financerService.deleteFinancer(data.id);
    return {};
  }
}
