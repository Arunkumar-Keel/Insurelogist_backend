import { Controller } from '@nestjs/common';
import { InsurerPincodeService } from './insurer-pincode.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerPincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';

@Controller('insurer-pincode')
export class InsurerPincodeController {
  constructor(private readonly insurerPincodeService: InsurerPincodeService) {}

   @GrpcMethod('MotorInsuranceService', 'CreateInsurerPincode')
    async createInsurerpincode(data: CreateInsurerPincodeDto) {
      return this.insurerPincodeService.createInsurerPincode(data);
    }
  
   @GrpcMethod('MotorInsuranceService', 'GetInsurerPincode')
  async getPincode({ id }: { id: string }) {
    const pincode = await this.insurerPincodeService.getPincode(id);
    return pincode
  
}
  
   
    @GrpcMethod('MotorInsuranceService', 'ListInsurerPincode')
    async listPincode(payload: { page: number;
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
  const result = await this.insurerPincodeService.listPincode(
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

  
  
    @GrpcMethod('MotorInsuranceService', 'UpdateInsurerPincode')
    async updatePincode(data: { id: string } & UpdateInsurerPincodeDto) {
      const { id, ...dto } = data;
      return this.insurerPincodeService.updatePincode(id, dto);
    }
  
    @GrpcMethod('MotorInsuranceService', 'DeleteInsurerPincode')
    async deletePincode(data: { ids: string[] }) {
     await this.insurerPincodeService.deletePincode(data.ids); return {};
    }
  
  }