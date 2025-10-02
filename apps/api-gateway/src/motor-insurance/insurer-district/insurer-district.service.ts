import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerDistrictValue } from './interface/insurer-district.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerDistrict(data: CreateInsurerDistrictDto): Observable<InsurerDistrictValue>;
  GetInsurerDistrict(data: { id: string }): Observable<InsurerDistrictValue>;
  ListInsurerDistrict(data: { page: number; limit: number }): Observable<{
    items: InsurerDistrictValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerDistrict(data: { id: string } & UpdateInsurerDistrictDto): Observable<InsurerDistrictValue>;
  deleteInsurerDistrict(data: { id: string }): Observable<{}>;
}
@Injectable()
export class InsurerDistrictService {
 private grpcService: IMotorInsuranceServiceGrpc;
      
      
            constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
        onModuleInit() {
          this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
        }
  async createDistrict(dto: CreateInsurerDistrictDto) {
      return await firstValueFrom(this.grpcService.CreateInsurerDistrict(dto));
  
    }
    
   
    async getDistrict(id: string) {
      return await firstValueFrom(this.grpcService.GetInsurerDistrict({ id }));
    }
  
    async listDistrict(pagination: { page: number; limit: number }) {
  const res = await firstValueFrom(
    this.grpcService.ListInsurerDistrict({
      page: pagination.page,
      limit: pagination.limit,
    })
  );

  return {
    items: res.items || [],
    total: res.totalItems || 0,   // proto fields
    currentPage: pagination.page, // derive locally
    totalPages: Math.ceil((res.totalItems || 0) / pagination.limit), // calculate manually
  };
}


   
    async updateDistrict(dto: UpdateInsurerDistrictDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerDistrict(dto));
    }
  
    async deleteDistrict(id: string) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerDistrict({ id })
      );
    }
    
}

