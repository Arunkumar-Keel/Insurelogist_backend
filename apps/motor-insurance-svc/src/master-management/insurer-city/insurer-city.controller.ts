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
async listCity(payload: {
  page?: number;
  limit?: number;
  countryId?: string;
  stateId?: string;
  districtId?: string;
  active?: boolean;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page = 1,
    limit = 10,
    countryId,
    stateId,
    districtId,
    active,
    deleted,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  } = payload;

  const filters = { countryId, stateId, districtId, active, deleted };

  const result = await this.insurerCityService.listCity(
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
    totalItems = 0,
    currentPage = page,
    totalPages = Math.ceil(totalItems / limit),
  } = result;

  return {
    items,
    total: totalItems,
    currentPage,
    totalPages,
  };
}


      
    @GrpcMethod('MotorInsuranceService', 'UpdateInsurerCity')
    async updateCity(data: { id: string } & UpdateInsurerCityDto) {
      const { id, ...dto } = data;
      return this.insurerCityService.updateCity(id, dto);
    }
      
    @GrpcMethod('MotorInsuranceService', 'DeleteInsurerCity')
   async  deleteCity(data: {ids: string[]  }) {
     await  this.insurerCityService.deleteCity(data.ids); 
      return {};
    }
}
