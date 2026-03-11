import { Controller } from '@nestjs/common';
import { InsurerCityService } from './insurer-city.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';

@Controller('insurer-city')
export class InsurerCityController {
  constructor(private readonly insurerCityService: InsurerCityService) {}

  @GrpcMethod('MotorInsuranceService', 'CreateInsurerCity')
  async createInsurerCity(data: CreateInsurerCityDto& { meta?: any }) {
    const created = await this.insurerCityService.createCity(data);
    return { city: created };
  }

  @GrpcMethod('MotorInsuranceService', 'GetInsurerCity')
  async getCity(payload: { id: string ,meta?: any}) {
    const { id, meta } = payload;
    const city = await this.insurerCityService.getCity(id,meta);
    return { city };
  }

  @GrpcMethod('MotorInsuranceService', 'ListInsurerCities')
  async listCity(payload: {
    page?: number;
    limit?: number;
    gInsurerId?: string;
    iDistrictId?: string;
    isActive?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      gInsurerId,
      iDistrictId,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = payload;

    const filters = { gInsurerId, iDistrictId, isActive };
    const result = await this.insurerCityService.listCity(
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    );

    const {
      items = [],
      totalItems = 0,
      currentPage = page,
      totalPages = Math.ceil(totalItems / limit),
    } = result;

    return {
      items,
      totalItems,
      currentPage,
      totalPages,
    };
  }

  @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCity')
  async updateCity(data: { id: string,meta?: any } & UpdateInsurerCityDto) {
    const { id,meta, ...dto } = data;
    const updated = await this.insurerCityService.updateCity(id, dto,meta);
    return { city: updated };
  }

  @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCity')
  async deleteCity(data: { ids: string[],meta?: any }) {
    await this.insurerCityService.deleteCity(data.ids,data.meta);
    return {};
  }
}
