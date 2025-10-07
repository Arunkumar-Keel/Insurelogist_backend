import { Controller } from '@nestjs/common';
import { InsurerCityService } from './insurer-city.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';

@Controller('insurer-city')
export class InsurerCityController {
  constructor(private readonly insurerCityService: InsurerCityService) {}

   @GrpcMethod('MotorInsuranceService', 'CreateInsurerCity')
    async createInsurerCity(data: CreateInsurerCityDto) {
      const created = await this.insurerCityService.createCity(data);
      return { country: created };
    }
      
    @GrpcMethod('MotorInsuranceService', 'GetInsurerCity')
    async getCity({ id }: { id: string }) {
      const country = await this.insurerCityService.getCity(id);
      return {country};
    }
     
    @GrpcMethod('MotorInsuranceService', 'ListInsurerCity')
    async listCity(data: { page: number; limit: number }) {
      const page = data.page || 1;
      const limit = data.limit || 10;
  
      const { items, totalItems } = await this.insurerCityService.listCity(page, limit);
  
      const totalPages = Math.ceil(totalItems / limit);
  
      return {
        items,
        totalItems,
        totalPages,
        currentPage: page,
      };
    }
      
    @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCity')
    async updateCity(data: { id: string } & UpdateInsurerCityDto) {
      const { id, ...dto } = data;
      return this.insurerCityService.updateCity(id, dto);
    }
      
    @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCity')
    deleteCity(data: { id: string }) {
      this.insurerCityService.deleteCity(data.id); 
      return {};
    }
}
