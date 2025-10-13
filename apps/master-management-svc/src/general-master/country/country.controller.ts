import { Controller } from '@nestjs/common';
import { CountryService } from './country.service';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('country')
export class CountryController {
  constructor(private readonly countryService: CountryService

  ) { }
  @GrpcMethod('MasterManagementService', 'CreateGeneralCountry')
  async createGeneralCountry(data: CreateGeneralCountryDto) {
    const country = await this.countryService.createGeneralCountry(data);
    return { country };

  }



  @GrpcMethod('MasterManagementService', 'GetGeneralCountry')
  async getCountry({ id }: { id: string }) {
    const country = await this.countryService.getCountry(id);
    return country;
  }
  @GrpcMethod('MasterManagementService', 'GetCountryIplId')
  async getCountryIplId(data: { iplCountryId: string }) {
    return this.countryService.getCountryIplId(data.iplCountryId);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCountries')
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
    const result = await this.countryService.listCountry(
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



  @GrpcMethod('MasterManagementService', 'UpdateGeneralCountry')
  async updateCountry(data: { id: string } & UpdateGeneralCountryDto) {
    const { id, ...dto } = data;
    return this.countryService.updateCountry(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCountry')
  async deleteCountry(data: { ids: string[] }) {
    await this.countryService.deleteCountry(data.ids);
    return {}
  }

  @GrpcMethod('MasterManagementService', 'CountrySearch')
  async countrySearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.countryService.countrySearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }
}


