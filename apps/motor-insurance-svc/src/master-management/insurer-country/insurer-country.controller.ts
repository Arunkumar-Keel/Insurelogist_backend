import { Controller } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { CreateInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('insurer-country')
export class InsurerCountryController {
  constructor(private readonly insurerCountryService: InsurerCountryService) {}
 
  @GrpcMethod('MotorInsuranceService', 'CreateInsurerCountry')
  async createInsurerCountry(data: CreateInsurerCountryDto) {
    const created = await this.insurerCountryService.createCountry(data);
    return { country: created };
  }
    
  @GrpcMethod('MotorInsuranceService', 'GetInsurerCountry')
  async getCountry({ id }: { id: string }) {
    const country = await this.insurerCountryService.getCountry(id);
    return {country};
  }
   
  @GrpcMethod('MotorInsuranceService', 'ListInsurerCountries')
  async listCountry(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.insurerCountryService.listCountries(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
    
  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCountry')
  async updateCountry(data: { id: string } & UpdateInsurerCountryDto) {
    const { id, ...dto } = data;
    return this.insurerCountryService.updateCountry(id, dto);
  }
    
  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCountry')
  deleteCountry(data: { id: string }) {
    this.insurerCountryService.deleteCountry(data.id); 
    return {};
  }

    
}
