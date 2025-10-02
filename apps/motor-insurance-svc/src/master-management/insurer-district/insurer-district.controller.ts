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
    async listDistrict(data: { page: number; limit: number }) {
      const page = data.page || 1;
      const limit = data.limit || 10;
  
      const { items, totalItems } = await this.insurerDistrictService.listDistrict(page, limit);
  
      const totalPages = Math.ceil(totalItems / limit);
  
      return {
        items,
        totalItems,
        totalPages,
        currentPage: page,
      };
    }
      
    @GrpcMethod('MotorInsuranceService', 'UpdateInsurerDistrict')
    async updateDistrict(data: { id: string } & UpdateInsurerDistrictDto) {
      const { id, ...dto } = data;
      return this.insurerDistrictService.updateDistrict(id, dto);
    }
      
    @GrpcMethod('MotorInsuranceService', 'DeleteInsurerDistrict')
    deleteDistrict(data: { id: string }) {
      this.insurerDistrictService.deleteDistrict(data.id); 
      return {};
    }
  
      
  
  
}