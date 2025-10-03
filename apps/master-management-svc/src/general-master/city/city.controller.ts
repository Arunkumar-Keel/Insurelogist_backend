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
   async listCity(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.cityService.listCity(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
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
