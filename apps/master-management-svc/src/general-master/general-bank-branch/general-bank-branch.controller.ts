import { Controller } from '@nestjs/common';
import { GeneralBankBranchService } from './general-bank-branch.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateBranchWithAddressDto } from '../../motor-master/dtos/branch-address-map.dto';


@Controller('general-bank-branch')
export class GeneralBankBranchController {
  constructor(private readonly generalBankBranchService: GeneralBankBranchService) {}

    @GrpcMethod('MasterManagementService', 'CreateBranch')
  async createBranch(dto: { branchWithAddress: CreateBranchWithAddressDto }) {
    const { branch, address } = dto.branchWithAddress;
    const result = await this.generalBankBranchService.createBranchWithAddress({ branch, address });
    return { branch: { branch: result?.branch, address: result?.address } };
  }

//   @GrpcMethod('MasterManagementService', 'GetBranch')
//   async getBranch(data: { id: string }) {
//     return this.vehicleService.getBranchWithAddress(data.id);
//   }

//   @GrpcMethod('MasterManagementService', 'UpdateBranch')
//   async updateBranch(data: UpdateBranchWithAddressDto) {
//     const result = await this.vehicleService.updateBranch(data);
//     console.log('result', result)
//     return result
//   }

//   @GrpcMethod('MasterManagementService', 'ListBranches')
//   async listBranch(data: { page: number; limit: number; filters?: Record<string, string>; }) {
//     const page = data.page || 1;
//     const limit = data.limit || 10;
//     const filterMap = data.filters || {};

//     const servicePayload = {
//       page,
//       limit,
//       searchTerm: filterMap.searchTerm,
//       sortBy: filterMap.sortBy,
//       sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
//       active: filterMap.active !== undefined ? filterMap.active === 'true' : undefined,
//       deleted: filterMap.deleted ? filterMap.deleted === 'true' : false,
//       bankId: filterMap.bankId,
//       entityTypeId: filterMap.entityTypeId,
//       pinCodeId: filterMap.pinCodeId,
//       cityId: filterMap.cityId,
//       districtId: filterMap.districtId,
//       stateId: filterMap.stateId,
//       countryId: filterMap.countryId,
//       dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
//       createdBy: filterMap.createdBy,
//       updatedBy: filterMap.updatedBy,
//     };


//     const { items, totalItems } = await this.vehicleService.listBranch(servicePayload);
//     const totalPages = Math.ceil(totalItems / limit);

//     return { items, totalItems, totalPages, currentPage: page };
//   }

//   @GrpcMethod('MasterManagementService', 'DeleteBranch')
//   async deleteBranch(data: { id: string }) {
//     await this.vehicleService.deleteBranch(data.id);
//     return {};
//   }
}
