import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCityDto, ListGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from '../dtos/motor-general-city.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CityValue } from './interface/general-city.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createGeneralCity(data: CreateGeneralCityDto): Observable<CityValue>;
  listGeneralCity(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<CityValue[]>;
  getGeneralCity(data: { id: string }): Observable<CityValue>;
  updateGeneralCity(data: { id: string } & UpdateGeneralCityDto): Observable<CityValue>;
  deleteGeneralCity(data: { id: string }): Observable<{}>;
  listCityAll(data: {}): Observable<{ items: CityValue[] }>;
  citySearch(data: SearchGeneralCityDto): Observable<{ items: SearchGeneralCityDto[]; total: number }>;
}
@Injectable()
export class CityService {
    private grpcService: IMasterManagementServiceGrpc;

 constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }    
  async createGeneralCity(dto: CreateGeneralCityDto) {
     return await firstValueFrom(this.grpcService.createGeneralCity(dto));
   }
 
   async listCityAll() {
     const res = await firstValueFrom(this.grpcService.listCityAll({}));
     return res.items;
   }
 
   async getCity(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralCity({ id }));
   }
   async listCity(filterDto: ListGeneralCityDto) {
     return await firstValueFrom(
       this.grpcService.listGeneralCity(filterDto)
     );
   }
 
   async updateCity(dto: UpdateGeneralCityDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralCity(dto));
   }
 
   async deleteCity(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralCity({ id })
     );
   }
   async citySearch(searchDto: SearchGeneralCityDto) {
     return await firstValueFrom(
       this.grpcService.citySearch(searchDto)
     );
 
   }
}
