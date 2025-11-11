import { Controller } from '@nestjs/common';
import { CityService } from './city.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralCityDto, UpdateGeneralCityDto, ListGeneralCityDto } from './dto/city.dto';

@Controller('city')
export class CityController {
  constructor(private readonly cityService: CityService) { }

  @GrpcMethod('MasterManagementService', 'CreateGeneralCity')
  async createGeneralCity(data: CreateGeneralCityDto & { meta?: any }) {
    const { meta, ...dto } = data;
    return this.cityService.createGeneralCity(dto, meta);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralCity')
  async getCity({ id }: { id: string; meta?: any }) {
    const state = await this.cityService.getCity(id);
    return state;
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCity')
  async listCity(payload: ListGeneralCityDto) {
    const {
      page,
      limit,
      countryId,
      stateId,
      districtId,
      isActive,
      createdBy,
      updatedBy,
      deleted,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    } = payload;

    const filters = {
      countryId,
      stateId,
      districtId,
      isActive,
      createdBy,
      updatedBy,
      deleted,
    };

    const result = await this.cityService.listCity(
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );

    const {
      items = [],
      total = 0,
      currentPage = page,
      totalPages = Math.ceil(total / (limit || 1)),
    } = result;
    return {
      items,
      total,
      currentPage,
      totalPages,
    };
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralCity')
  async updateCity(data: { id: string, meta?: any } & UpdateGeneralCityDto) {
    const { id, meta, ...dto } = data;
    return this.cityService.updateCity(id, dto, meta);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCity')
  async deleteCity(data: { ids: string[], meta?: any }) {
    await this.cityService.deleteCity(data.ids, data.meta);
  }

  //    @GrpcMethod('MasterManagementService', 'CitySearch')
  //    async CitySearch({
  //      page,
  //      limit,
  //      search,
  //    }: {
  //      page: number;
  //      limit: number;
  //      search?: string;
  //    }) {
  //      return this.cityService.citySearch({
  //        page: page || 1,
  //        limit: limit || 10,
  //        search,
  //      });
  //    }
}
