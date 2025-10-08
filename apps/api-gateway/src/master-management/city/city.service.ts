import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dto/city.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { CityValue } from './interface/general-city.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createGeneralCity(data: CreateGeneralCityDto): Observable<CityValue>;
  listGeneralCity(data: { page: number; limit: number }): Observable<{
      items: CityValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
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
 async listCity(pagination: { page: number; limit: number;filters?: Record<string, any> }) {
  const { page, limit, filters = {} } = pagination;
  const res = await firstValueFrom(
    this.grpcService.listGeneralCity({
       page,
      limit,
      ...filters,
    })
  );


  const total = (res as any).total !== undefined ? (res as any).total : res.totalItems || 0;

  return {
    items: res.items || [],
    total: total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
  };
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
