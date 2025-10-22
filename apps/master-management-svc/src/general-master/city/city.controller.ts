import { Controller} from '@nestjs/common';
import { CityService } from './city.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralCityDto, UpdateGeneralCityDto } from './dto/city.dto';

@Controller('city')
export class CityController {
  constructor(private readonly cityService: CityService) {}

  @GrpcMethod('MasterManagementService', 'CreateGeneralCity')
   async createGeneralCity(data:CreateGeneralCityDto ) {
     return this.cityService.createGeneralCity(data);
   }
 
   @GrpcMethod('MasterManagementService', 'GetGeneralCity')
   async getCity({ id }: { id: string }) {
     const state = await this.cityService.getCity(id);
     return state;
   }
  
@GrpcMethod('MasterManagementService', 'ListGeneralCity')
async listCity(payload: {
  page?: number;
  limit?: number;
  countryId?: string;
  stateId?: string;
  districtId?: string;
  active?: boolean;
  createdBy?: string;
  updatedBy?: string;
  deleted?: boolean;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page,
    limit,
    countryId,
    stateId,
    districtId,
    active,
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
    active,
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

  @GrpcMethod('MasterManagementService', 'GetCityIplId')
  async getCityIplId(data: { iplCityId: string }) {
    return this.cityService.getCityIplId(data.iplCityId);
  }
   @GrpcMethod('MasterManagementService', 'UpdateGeneralCity')
   async updateCity(data: { id: string } & UpdateGeneralCityDto) {
     const { id, ...dto } = data;
     return this.cityService.updateCity(id, dto);
   }
 
   @GrpcMethod('MasterManagementService', 'DeleteGeneralCity')
   async deleteCity(data: { ids: string[] }) {
     await this.cityService.deleteCity(data.ids); 
   }
 
   @GrpcMethod('MasterManagementService', 'CitySearch')
   async CitySearch({
     page,
     limit,
     search,
   }: {
     page: number;
     limit: number;
     search?: string;
   }) {
     return this.cityService.citySearch({
       page: page || 1,
       limit: limit || 10,
       search,
     });
   }
}
