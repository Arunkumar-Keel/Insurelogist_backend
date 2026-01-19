import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { InsurerBankBranchService } from './insurer-bank-branch.service';
import { CreateInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../model/dtos/insurer-bank-branch.dto';

@Controller()
export class InsurerBankBranchController {
  constructor(private readonly bankService: InsurerBankBranchService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerBankBranch')
  async createBankBranch(data: CreateInsurerBankBranchDto & { meta?: any }) {
    const create = await this.bankService.createBankBranch(data);
    return { branch: create }
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerBankBranch')
  async getBankBranch(data: { id: string, meta?: any }) {
    const getById = await this.bankService.getBankBranch(data.id, data.meta);
    return { branch: getById }
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerBankBranch')
  async updateBankBranch(data: { id: string, meta?: any } & UpdateInsurerBankBranchDto) {
    const { id, meta, ...dto } = data;
    const update = await this.bankService.updateBankBranch(id, dto, meta);
    return { branch: update }
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerBankBranches')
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
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
      gInsurerId: filterMap.gInsurerId,
      gBankBranchId: filterMap.gBankBranchId,
      iBankId: filterMap.iBankId,
      code: filterMap.code,
      branchCode: filterMap.branchCode,

    };
    const { items, totalItems } = await this.bankService.listBankBranches(servicePayload);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerBankBranch')
  async deleteBankBranch(data: { ids: string[], meta?: any }) {
    return this.bankService.deleteBankBranch(data.ids, data.meta);
  }
}