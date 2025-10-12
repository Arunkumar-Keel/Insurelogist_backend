import { Controller } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';

@Controller('insurer-district')
export class InsurerDistrictController {
  constructor(private readonly insurerDistrictService: InsurerDistrictService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerDistrict')
    async createInsurerDistrict(data: CreateInsurerDistrictDto) {
      const created = await this.insurerDistrictService.createDistrict(data);
      return { district: created };
    }
      
    @GrpcMethod('MotorInsuranceService', 'GetInsurerDistrict')
    async getDistrict({ id }: { id: string }) {
      const district = await this.insurerDistrictService.getDistrict(id);
      return {district};
    }
     
    @GrpcMethod('MotorInsuranceService', 'ListInsurerDistrict')
async listDistricts(data: {
  page?: number;
  limit?: number;
  stateId?: string;
  countryId?: string; 
  insurerStateId?: string;
  name?: string;
  displayName?: string;
  active?: boolean;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: string;
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const page = data.page || 1;
  const limit = data.limit || 10;

  const filters: Record<string, any> = {
    name: data.name,
    displayName: data.displayName,
    active: data.active,
    deleted: data.deleted,
  };

  const result = await this.insurerDistrictService.listDistrict(
    page,
    limit,
    data.stateId,
    data.countryId, 
    data.insurerStateId,
    filters,
    data.sortBy || 'name',
    (data.sortOrder as 'asc' | 'desc') || 'asc',
    data.searchTerm,
    data.dropdown || false
  );

  return {
    items: result.items,
    totalItems: result.total,
    totalPages: result.totalPages,
    currentPage: result.currentPage,
    limit: result.limit,
  };
}
      
    @GrpcMethod('MotorInsuranceService', 'UpdateInsurerDistrict')
    async updateDistrict(data: { id: string } & UpdateInsurerDistrictDto) {
      const { id, ...dto } = data;
      return this.insurerDistrictService.updateDistrict(id, dto);
    }
      
    @GrpcMethod('MotorInsuranceService', 'DeleteInsurerDistrict')
    async deleteDistrict(data: { ids: string[] } ) {
     await this.insurerDistrictService.deleteDistrict(data.ids); 
      return {};
    }
  
      
  
  
}