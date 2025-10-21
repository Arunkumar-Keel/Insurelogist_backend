import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerBankBranchService } from './insurer-bank-branch.service';
import { CreateInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../model/dtos/insurer-bank-branch.dto';

@Controller()
export class InsurerBankBranchController {
  constructor(private readonly bankService: InsurerBankBranchService) {}

  @GrpcMethod('InsurerService', 'CreateInsBankBranch')
  async createBankBranch(data: CreateInsurerBankBranchDto) {
    return this.bankService.createBankBranch(data);
  }

  @GrpcMethod('InsurerService', 'GetInsBankBranch')
  async getBankBranch(data: { id: string }) {
    return this.bankService.getBankBranch(data.id);
  }

  @GrpcMethod('InsurerService', 'UpdateInsBankBranch')
  async updateBankBranch(data: { id: string } & UpdateInsurerBankBranchDto) {
    return this.bankService.updateBankBranch(data);
  }

  @GrpcMethod('InsurerService', 'ListInsBankBranch')
  async listBankBranches(data: { page: number; limit: number; filters?: Record<string, string>; }) {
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

    const { items, totalItems } = await this.bankService.listBankBranches(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('InsurerService', 'DeleteInsBankBranch')
  async deleteBankBranch(data: { id: string }) {
    await this.bankService.deleteBankBranch(data.id);
    return {};
  }
}
