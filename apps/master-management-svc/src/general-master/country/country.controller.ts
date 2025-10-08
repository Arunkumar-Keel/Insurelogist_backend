import { Controller} from '@nestjs/common';
import { CountryService } from './country.service';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto } from './dto/country.dto';
import { GrpcMethod } from '@nestjs/microservices';

@Controller('country')
export class CountryController {
  constructor(private readonly countryService: CountryService

         ) { }
     @GrpcMethod('MasterManagementService', 'CreateGeneralCountry')
      async createGeneralCountry(data: CreateGeneralCountryDto) {
        return this.countryService.createGeneralCountry(data);
      }
    
   
    
      @GrpcMethod('MasterManagementService', 'GetGeneralCountry')
      async getCountry({ id }: { id: string }) {
        const country = await this.countryService.getCountry(id);
        return country;
      }
    
    @GrpcMethod('MasterManagementService', 'ListGeneralCountries')
async listCountry(
  data: { page?: number; limit?: number }
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const { page = 1, limit = 10 } = data; 

  try {
    const result = await this.countryService.listCountry(page, limit);

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages:
        result.totalPages ||
        Math.ceil((result.total || 0) / (limit || 1)),
    };
  } catch (error) {
    console.error('Error listing countries:', error);
    throw new Error('Failed to fetch countries list');
  }
}

    
      @GrpcMethod('MasterManagementService', 'UpdateGeneralCountry')
      async updateCountry(data: { id: string } & UpdateGeneralCountryDto) {
        const { id, ...dto } = data;
        return this.countryService.updateCountry(id, dto);
      }
    
      @GrpcMethod('MasterManagementService', 'DeleteGeneralCountry')
      deleteCountry(data: { id: string }) {
        this.countryService.deleteCountry(data.id); return {};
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


