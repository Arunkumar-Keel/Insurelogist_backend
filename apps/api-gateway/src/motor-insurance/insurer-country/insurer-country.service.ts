import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { InsurerCountryValue } from './interface/insurer-country.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerCountry(data: CreateInsurerCountryDto): Observable<InsurerCountryValue>;
  GetInsurerCountry(data: { id: string }): Observable<InsurerCountryValue>;
  ListInsurerCountries(data: { page: number; limit: number }): Observable<{
    items: InsurerCountryValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerCountry(data: { id: string } & UpdateInsurerCountryDto): Observable<InsurerCountryValue>;
  deleteInsurerCountry(data: { id: string }): Observable<{}>;
}
@Injectable()
export class InsurerCountryService {
 private grpcService: IMotorInsuranceServiceGrpc;
     
     
           constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
       onModuleInit() {
         this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
       }
   async CreateInsurerCountry(dto: CreateInsurerCountryDto) {
      return await firstValueFrom(this.grpcService.CreateInsurerCountry(dto));
  
    }
    
   
    async GetInsurerCountry(id: string) {
      return await firstValueFrom(this.grpcService.GetInsurerCountry({ id }));
    }
  
    async listInsurerCountry(pagination: { page: number; limit: number }) {
  const res = await firstValueFrom(
    this.grpcService.ListInsurerCountries({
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


   
    async updateInsurerCountry(dto: UpdateInsurerCountryDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerCountry(dto));
    }
  
    async deleteInsurerCountry(id: string) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerCountry({ id })
      );
    }
    
}
