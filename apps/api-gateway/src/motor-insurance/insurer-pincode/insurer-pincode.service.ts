import { Inject, Injectable } from '@nestjs/common';
import { CreateInsurerPincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';
import { InsurerPincodeValue } from './interface/insurer-pincode.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';


interface IMotorInsuranceServiceGrpc {

 createInsurerPincode(data: CreateInsurerPincodeDto): Observable<InsurerPincodeValue>;
  listInsurerPincode(ata: { page: number; limit: number }): Observable<{
      items: InsurerPincodeValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  getInsurerPincode(data: { id: string }): Observable<InsurerPincodeValue>;
  updateInsurerPincode(data: { id: string } & UpdateInsurerPincodeDto): Observable<InsurerPincodeValue>;
  deleteInsurerPincode(data: { id: string }): Observable<{}>;
  listPincodeAll(data: {}): Observable<{ items: InsurerPincodeValue[] }>;
}
@Injectable()
export class InsurerPincodeService {
  private grpcService: IMotorInsuranceServiceGrpc;
        
        
              constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
          onModuleInit() {
            this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
          }
  async createInsurerPincode(dto: CreateInsurerPincodeDto) {
      return await firstValueFrom(this.grpcService.createInsurerPincode(dto));
    }
  
   
  
    async getPincode(id: string) {
      return await firstValueFrom(this.grpcService.getInsurerPincode({ id }));
    }
    async listPincode(pagination: { page: number; limit: number }) {
   const res = await firstValueFrom(
     this.grpcService.listInsurerPincode({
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
  
    async updatePincode(dto: UpdateInsurerPincodeDto & { id: string }) {
      return await firstValueFrom(this.grpcService.updateInsurerPincode(dto));
    }
  
    async deletePincode(id: string) {
      return await firstValueFrom(
        this.grpcService.deleteInsurerPincode({ id })
      );
    }
 
   
}
