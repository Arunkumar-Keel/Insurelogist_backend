import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerBankService } from './insurer-bank.service';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../model/dtos/insurer-bank.dto';

@Controller()
export class InsurerBankController {
  constructor(private readonly bankService: InsurerBankService) {}

  @GrpcMethod('InsurerService', 'CreateInsurerBank')
  async createBank(data: CreateInsurerBankDto) {
    return this.bankService.createBank(data);
  }

  @GrpcMethod('InsurerService', 'GetInsurerBank')
  async getBank(data: { id: string }) {
    return this.bankService.getBank(data.id);
  }

  @GrpcMethod('InsurerService', 'UpdateInsurerBank')
  async updateBank(data: { id: string } & UpdateInsurerBankDto) {
    return this.bankService.updateBank(data);
  }

  @GrpcMethod('InsurerService', 'ListInsurerBanks')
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
    };

    const { items, totalItems } = await this.bankService.listBanks(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('InsurerService', 'DeleteInsurerBank')
  async deleteBank(data: { ids: string[] }) {
    return this.bankService.deleteBank(data.ids);
  }
}