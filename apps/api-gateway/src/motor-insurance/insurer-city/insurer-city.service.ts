import { Inject, Injectable } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';
import { CityValue } from './interface/insurer-city.interface';
import { firstValueFrom, Observable } from 'rxjs';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerCity(data: CreateInsurerCityDto): Observable<CityValue>;
  GetInsurerCity(data: { id: string }): Observable<CityValue>;
  ListInsurerCity(data: { page: number; limit: number }): Observable<{
    items: CityValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerCity(data: { id: string } & UpdateInsurerCityDto): Observable<CityValue>;
  deleteInsurerCity(data: { id: string }): Observable<{}>;
}
@Injectable()
export class InsurerCityService {
 private grpcService: IMotorInsuranceServiceGrpc;
      
      
            constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
        onModuleInit() {
          this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
        }
 async createInsurerCity(dto: CreateInsurerCityDto) {
      return await firstValueFrom(this.grpcService.CreateInsurerCity(dto));
    }
  
   
  
    async getCity(id: string) {
      return await firstValueFrom(this.grpcService.GetInsurerCity({ id }));
    }
    async listCity(pagination: { page: number; limit: number }) {
   const res = await firstValueFrom(
     this.grpcService.ListInsurerCity({
       page: pagination.page,
       limit: pagination.limit,
     })
   );
 
   return {
     items: res.items || [],
     total: res.totalItems || 0,   
     currentPage: pagination.page, 
     totalPages: Math.ceil((res.totalItems || 0) / pagination.limit), 
   };
 }
   
    async updateCity(dto: UpdateInsurerCityDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerCity(dto));
    }
  
    async deleteCity(id: string) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerCity({ id })
      );
    }
 
   
 
}
