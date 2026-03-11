import { Controller } from '@nestjs/common';
import { CountryService } from './country.service';
import { CreateGeneralCountryDto, ListGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('country')
export class CountryController {
  constructor(private readonly countryService: CountryService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralCountry')
  async createGeneralCountry(data: CreateGeneralCountryDto& { meta?: any }) {
        const { meta, ...dto } = data;

    const country = (await this.countryService.createGeneralCountry(dto,meta)) as any;

    return {
      id: country.id,
      name: country.name,
      code: country.code ?? '',
      displayName: country.displayName ?? '',
      logo: country.logo ?? '',
      isActive: country.isActive,
      createdAt: country.createdAt.toISOString(),
      updatedAt: country.updatedAt.toISOString(),
    };
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralCountry')
  async getCountry(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    return this.countryService.getCountry(id,meta);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCountries')
  async listCountry(dto: ListGeneralCountryDto) {
    const result = await this.countryService.listCountry(
      dto.page,
      dto.limit,
      {
        name: dto.name,
        code: dto.code,
        displayName: dto.displayName,
        isActive: dto.isActive,
        createdBy: dto.createdBy,
        updatedBy: dto.updatedBy,
        deleted: dto.deleted,
      },
      dto.sortBy,
      dto.sortOrder,
      dto.searchTerm,
      dto.dropdown,
    );

    const { items = [], total = 0 } = result;
    return {
      items,
      total,
      currentPage: dto.page,
      totalPages: Math.ceil(total / dto.limit),
      dropdown: dto.dropdown,
    };
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralCountry')
  async updateCountry(data: { id: string, meta?: any } & UpdateGeneralCountryDto) {
  const { id,meta,  ...dto } = data;
    return this.countryService.updateCountry(id, dto,meta);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCountry')
  async deleteCountry(data: { ids: string[],meta?: any }) {
    await this.countryService.deleteCountry(data.ids,data.meta);
    return {};
  }
}