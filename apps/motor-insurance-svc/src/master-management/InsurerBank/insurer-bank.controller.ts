import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerBankService } from './insurer-bank.service';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../model/dtos/insurer-bank.dto';

@Controller()
export class InsurerBankController {
  constructor(private readonly bankService: InsurerBankService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerBank')
  async createBank(data: CreateInsurerBankDto & { meta?: any }) {
    const create = await this.bankService.createBank(data);
    return { bank: create }
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerBank')
  async getBank(data: { id: string, meta?: any }) {
    const { id, meta } = data;

    const findById = await this.bankService.getBank(id, meta);
    return { bank: findById }
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerBank')
  async updateBank(data: { id: string, meta?: any } & UpdateInsurerBankDto) {
    const { id, meta, ...dto } = data;
    const update = await this.bankService.updateBank(id, dto, meta);
    return { bank: update }
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerBanks')
  async listBanks(data: { page: number; limit: number; filters?: Record<string, string>; }) {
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
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
      gInsurerId: filterMap.gInsurerId,
      gBankId: filterMap.gBankId,
    };

    const { items, totalItems } = await this.bankService.listBanks(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerBank')
  async deleteBank(data: { ids: string[] }) {
    return this.bankService.deleteBank(data.ids);
  }
}