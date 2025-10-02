import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerStateDto, UpdateInsurerStateDto } from './dto/insurer-state.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerStateValue } from './interface/insurer-state.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerState(data: CreateInsurerStateDto): Observable<InsurerStateValue>;
  ListInsurerState(data: {}): Observable<{ items: InsurerStateValue[] }>;
  GetInsurerState(data: { id: string }): Observable<InsurerStateValue>;
  ListInsurerState(data: { page: number; limit: number }): Observable<{
    items: InsurerStateValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateInsurerState(data: { id: string } & UpdateInsurerStateDto): Observable<InsurerStateValue>;
  deleteInsurerState(data: { id: string }): Observable<{}>;
}
@Injectable()
export class InsurerStateService {
   private grpcService: IMotorInsuranceServiceGrpc;

    constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
         onModuleInit() {
           this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
         }
     async CreateInsurerState(dto: CreateInsurerStateDto) {
        return await firstValueFrom(this.grpcService.CreateInsurerState(dto));
    
      }
      
     
      async GetInsurerState(id: string) {
        return await firstValueFrom(this.grpcService.GetInsurerState({ id }));
      }
    
      async listInsurerState(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.ListInsurerState({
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
  
  
     
      async updateInsurerState(dto: UpdateInsurerStateDto & { id: string }) {
        return await firstValueFrom(this.grpcService.updateInsurerState(dto));
      }
    
      async deleteInsurerState(id: string) {
        return await firstValueFrom(
          this.grpcService.deleteInsurerState({ id })
        );
      }
      
  }
  