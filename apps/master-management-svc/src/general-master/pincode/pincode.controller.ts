import { Controller } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { CreateGeneralPincodeDto, ListGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('pincode')
export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralPincode')
  async createGeneralpincode(data: CreateGeneralPincodeDto & { meta?: any }) {
     const { meta, ...dto } = data;
    return this.pincodeService.createGeneralPincode(dto, meta);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralPincode')
  async getPincode(payload: { id: string;meta?: any }) {
    const { id, meta } = payload;
    const pincode = await this.pincodeService.getPincode(id,meta);
     return pincode;
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralPincode')
 async listPincode(payload: ListGeneralPincodeDto) {
  const {
    page ,
    limit,
    countryId,
    stateId,
    districtId,
    cityId,
    isActive,
    createdBy,
    updatedBy,
    isDeleted,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  } = payload;
  const result = await this.pincodeService.listPincode(
    page,
    limit,
    {
      countryId,
      stateId,
      districtId,
      cityId,
      isActive,
      createdBy,
      updatedBy,
      isDeleted,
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
  async updatePincode(data: { id: string,meta?: any } & UpdateGeneralPincodeDto) {
    const { id,meta, ...dto } = data;
    return this.pincodeService.updatePincode(id, dto,meta);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralPincode')
 async  deletePincode(data:{ ids: string[] ,meta?: any}) {
   await this.pincodeService.deletePincode(data.ids,data.meta); return {};
  }

//   @GrpcMethod('MasterManagementService', 'PincodeSearch')
//   async PincodeSearch({
//     page,
//     limit,
//     search,
//   }: {
//     page: number;
//     limit: number;
//     search?: string;
//   }) {
//     return this.pincodeService.pincodeSearch({
//       page: page || 1,
//       limit: limit || 10,
//       search,
//     });
//   }


}
