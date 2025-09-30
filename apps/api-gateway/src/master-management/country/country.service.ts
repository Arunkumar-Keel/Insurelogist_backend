import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { ListGeneralCountryDto, SearchGeneralCountryDto, UpdateGeneralCountryDto,CreateGeneralCountryDto } from './dto/country.dto';
import { CountryValue } from './interfaces/general-country.interface';
interface IMasterManagementServiceGrpc {

    createGeneralCountry(data: CreateGeneralCountryDto): Observable<CountryValue>;
    listGeneralCountries(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<CountryValue[]>;
    getGeneralCountry(data: { id: string }): Observable<CountryValue>;
    updateGeneralCountry(data: { id: string } & UpdateGeneralCountryDto): Observable<CountryValue>;
    deleteGeneralCountry(data: { id: string }): Observable<{}>;
    countrySearch(data: SearchGeneralCountryDto): Observable<{ items: SearchGeneralCountryDto[]; total: number }>;
    listCountryAll(data: {}): Observable<{ items: CountryValue[] }>;
}
@Injectable()
export class CountryService {
  private grpcService: IMasterManagementServiceGrpc;
 
   constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }
 
 
  async createGeneralCountry(dto: CreateGeneralCountryDto) {
     return await firstValueFrom(this.grpcService.createGeneralCountry(dto));
   }
 
   async listCountryAll() {
     const res = await firstValueFrom(this.grpcService.listCountryAll({}));
     return res.items;
   }
 
   async getCountry(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralCountry({ id }));
   }
   async listCountry(filterDto: ListGeneralCountryDto) {
     return await firstValueFrom(
       this.grpcService.listGeneralCountries(filterDto)
     );
   }
 
   async updateCountry(dto: UpdateGeneralCountryDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralCountry(dto));
   }
 
   async deleteCountry(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralCountry({ id })
     );
   }
 
   async countrySearch(searchDto: SearchGeneralCountryDto) {
     return await firstValueFrom(
       this.grpcService.countrySearch(searchDto)
     );
   }
}
