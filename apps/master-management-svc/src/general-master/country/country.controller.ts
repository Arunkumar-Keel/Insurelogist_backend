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
    
      @GrpcMethod('MasterManagementService', 'ListCountryAll')
      async listCountryAll(_: {}) {
        return this.countryService.listCountryAll();
      }
    
      @GrpcMethod('MasterManagementService', 'GetGeneralCountry')
      async getCountry({ id }: { id: string }) {
        const country = await this.countryService.getCountry(id);
        return country;
      }
    
      @GrpcMethod('MasterManagementService', 'ListGeneralCountries')
      async listCountry(dto: {
        page: number;
        limit: number;
        name?: string;
        code?: string;
        displayName?: string;
        active?: boolean;
        createdBy?: string;
        updatedBy?: string;
        deleted?: boolean;
      }) {
        return this.countryService.listCountry(dto.page || 1, dto.limit || 10, {
          name: dto.name,
          code: dto.code,
          displayName: dto.displayName,
          active: dto.active,
          createdBy: dto.createdBy,
          updatedBy: dto.updatedBy,
          deleted: dto.deleted,
        });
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


