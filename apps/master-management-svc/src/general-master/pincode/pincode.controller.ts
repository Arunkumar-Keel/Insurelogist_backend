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

  @GrpcMethod('MasterManagementService', 'ListPincodeAll')
  async listPincodeAll(_: {}) {
    return this.pincodeService.listPincodeAll();
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralPincode')
  async listPincode({
    page,
    limit,
    countryId,
    stateId,
    districtId,
  }: {
    page: number;
    limit: number;
    countryId?: string;
    stateId?: string;
    districtId?: string;

  }) {


    const result = await this.pincodeService.listPincode(page, limit, {
      countryId,
      stateId,
      districtId,
    });

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),

    };
  }



  @GrpcMethod('MasterManagementService', 'UpdateGeneralPincode')
  async updatePincode(data: { id: string } & UpdateGeneralPincodeDto) {
    const { id, ...dto } = data;
    return this.pincodeService.updatePincode(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralPincode')
  deletePincode(data: { id: string }) {
    this.pincodeService.deletePincode(data.id); return {};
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
