import { Controller } from '@nestjs/common';
import { GeneralBankBranchService } from './general-bank-branch.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateBranchRequestDto, UpdateBranchWithAddressDto } from '../../motor-master/dtos/branch-address-map.dto';


@Controller('general-bank-branch')
export class GeneralBankBranchController {
  constructor(private readonly generalBankBranchService: GeneralBankBranchService) { }

  @GrpcMethod('MasterManagementService', 'CreateBranch')
  async createBranch(dto: CreateBranchRequestDto) {
    const { branch, address, contacts } = dto.branchWithAddress;
    const { meta } = dto;
    const result =
      await this.generalBankBranchService.createBranchWithAddress(
        { branch, address, contacts },
        meta,
      );

    return {
      branch: {
        branch: result?.branch,
        address: result?.address,
        contacts: result?.contacts,
      },
    };
  }


  @GrpcMethod('MasterManagementService', 'GetBranch')
  async getBranch(data: { id: string, meta?: any }) {
    const branchWithAddress = await this.generalBankBranchService.getBranchWithAddress(data.id,data.meta);
    return {
      branch: branchWithAddress,
    };
  }

 @GrpcMethod('MasterManagementService', 'UpdateBranch')
async updateBranch(dto: CreateBranchRequestDto) {
  const { branch, address, contacts } = dto.branchWithAddress;
  const { meta } = dto;

  const result =
    await this.generalBankBranchService.updateBranch(
      { branch, address, contacts },
      meta,
    );

  return { branch: result };
}

  @GrpcMethod('MasterManagementService', 'ListBranches')
  async listBranch(data: { page: number; limit: number; filters?: Record<string, string> }) {
    const page = data.page || 0;
    const limit = data.limit || 0;
    const filterMap = data.filters || {};

    const servicePayload = {
      page,
      limit,
      searchTerm: filterMap.searchTerm,
      sortBy: filterMap.sortBy,
      sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
      isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
      deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
      bankId: filterMap.bankId,
      entityTypeId: filterMap.entityTypeId,
      pincodeId: filterMap.pincodeId,
      cityId: filterMap.cityId,
      dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      createdBy: filterMap.createdBy,
      updatedBy: filterMap.updatedBy,
    };
    const serviceResponse = await this.generalBankBranchService.listBranch(servicePayload);
    const { items, totalItems } = serviceResponse.data;
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }


  @GrpcMethod('MasterManagementService', 'DeleteBranch')
  async deleteBranch(data: { ids: string[] ,meta?: any}) {
    await this.generalBankBranchService.deleteBranch(data.ids,data.meta);
    return {};
  }
}
