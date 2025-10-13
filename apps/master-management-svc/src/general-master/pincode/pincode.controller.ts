import { Controller } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { CreateGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('pincode')
export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralPincode')
  async createGeneralpincode(data: CreateGeneralPincodeDto) {
    return this.pincodeService.createGeneralPincode(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralPincode')
  async getPincode({ id }: { id: string }) {
    const pincode = await this.pincodeService.getPincode(id);

    if (!pincode) {
      return { items: [], total: 0 };
    }

    return {
      items: [pincode],
      total: 1,
    };
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralPincode')
 async listPincode(payload: {
  page: number;
  limit: number;
  countryId?: string;
  stateId?: string;
  districtId?: string;
  cityId?:string
  code?: string;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page ,
    limit,
    countryId,
    stateId,
    districtId,
    cityId,
    active,
    createdBy,
    updatedBy,
    deleted,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  } = payload;

  // Call the service
  const result = await this.pincodeService.listPincode(
    page,
    limit,
    {
      countryId,
      stateId,
      districtId,
      cityId,
      active,
      createdBy,
      updatedBy,
      deleted,
    },
    sortBy,
    sortOrder,
    searchTerm,
    dropdown
  );

  // Destructure with defaults
  const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;

  return {
    items,
    total,
    currentPage,
    totalPages,
    limit,
  };
}




  @GrpcMethod('MasterManagementService', 'UpdateGeneralPincode')
  async updatePincode(data: { id: string } & UpdateGeneralPincodeDto) {
    const { id, ...dto } = data;
    return this.pincodeService.updatePincode(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralPincode')
 async  deletePincode(data:{ ids: string[] }) {
   await this.pincodeService.deletePincode(data.ids); return {};
  }

  @GrpcMethod('MasterManagementService', 'PincodeSearch')
  async PincodeSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.pincodeService.pincodeSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }


}
