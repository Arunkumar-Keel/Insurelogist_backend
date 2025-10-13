import { Controller } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { CreateInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('insurer-country')
export class InsurerCountryController {
  constructor(private readonly insurerCountryService: InsurerCountryService) { }

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerCountry')
  async createInsurerCountry(data: CreateInsurerCountryDto) {
    const created = await this.insurerCountryService.createCountry(data);
    return { country: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerCountry')
  async getCountry({ id }: { id: string }) {
    const country = await this.insurerCountryService.getCountry(id);
    return { country };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerCountries')
  async listCountry({
    page,
    limit,
    name,
    code,
    displayName,
    active,
    createdBy,
    updatedBy,
    deleted,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  }: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    console.log(active, "active")
    const result = await this.insurerCountryService.listCountries(
      page,
      limit,
      { name, code, displayName, active, createdBy, updatedBy, deleted },
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    );

    const { items = [], total = 0, currentPage = page } = result;
    const totalPages = Math.ceil(total / limit);

    return {
      items,
      total,
      currentPage,
      totalPages,
      dropdown,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCountry')
  async updateCountry(data: { id: string } & UpdateInsurerCountryDto) {
    const { id, ...dto } = data;
    return this.insurerCountryService.updateCountry(id, dto);
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCountry')
  async deleteCountry(data: { ids: string[] }) {
   await  this.insurerCountryService.deleteCountry(data.ids);
    return {};
  }


}
