import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { GeneralPincodeValue } from '../interfaces/motor-general-pincode.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

 createGeneralPincode(data: CreateGeneralPincodeDto): Observable<GeneralPincodeValue>;
  listGeneralPincode(ata: { page: number; limit: number }): Observable<{
      items: GeneralPincodeValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  getGeneralPincode(data: { id: string }): Observable<GeneralPincodeValue>;
  updateGeneralPincode(data: { id: string } & UpdateGeneralPincodeDto): Observable<GeneralPincodeValue>;
  deleteGeneralPincode(data: { id: string }): Observable<{}>;
  listPincodeAll(data: {}): Observable<{ items: GeneralPincodeValue[] }>;
  pincodeSearch(data: SearchGeneralPincodeDto): Observable<{ items: SearchGeneralPincodeDto[]; total: number }>;
}
@Injectable()
export class PincodeService {
   private grpcService: IMasterManagementServiceGrpc;    
        constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
         onModuleInit() {
         this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
       }
  async createGeneralPincode(dto: CreateGeneralPincodeDto) {
     return await firstValueFrom(this.grpcService.createGeneralPincode(dto));
   }
 
   async listPincodeAll() {
     const res = await firstValueFrom(this.grpcService.listPincodeAll({}));
     return res.items;
   }
 
   async getPincode(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralPincode({ id }));
   }
   async listPincode(pagination: { page: number; limit: number }) {
  const res = await firstValueFrom(
    this.grpcService.listGeneralPincode({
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
 
   async updatePincode(dto: UpdateGeneralPincodeDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralPincode(dto));
   }
 
   async deletePincode(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralPincode({ id })
     );
   }
 async pincodeSearch(searchDto: SearchGeneralPincodeDto) {
     return await firstValueFrom(
       this.grpcService.pincodeSearch(searchDto)
     );
 
   }
  
}
