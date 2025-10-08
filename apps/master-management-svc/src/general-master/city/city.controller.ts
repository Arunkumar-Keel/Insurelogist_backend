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
   @GrpcMethod('MasterManagementService', 'ListCityAll')
   async listCityAll(_: {}) {
     return this.cityService.listCityAll();
   }
   @GrpcMethod('MasterManagementService', 'ListGeneralCity')
async listCity(data: {
  page?: number;
  limit?: number;
  countryId?: string;
  stateId?: string;
  districtId?: string;
}): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const {
    page = 1,
    limit = 10,
    countryId,
    stateId,
    districtId,
  } = data;

  try {
    const result = await this.cityService.listCity(page, limit, {
      countryId,
      stateId,
      districtId,
    });

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages:
        result.totalPages ||
        Math.ceil((result.total || 0) / (limit || 1)),
    };
  } catch (error) {
    console.error('Error fetching city list:', error);
    throw new Error('Failed to fetch city list');
  }
}

 
   @GrpcMethod('MasterManagementService', 'UpdateGeneralCity')
   async updateCity(data: { id: string } & UpdateGeneralCityDto) {
     const { id, ...dto } = data;
     return this.cityService.updateCity(id, dto);
   }
 
   @GrpcMethod('MasterManagementService', 'DeleteGeneralCity')
   deleteCity(data: { id: string }) {
     this.cityService.deleteCity(data.id); return {};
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
