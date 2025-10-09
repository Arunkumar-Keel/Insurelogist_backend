import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { DiscountValue } from './interface/general-discount.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
  CreateGeneralDiscount(data: CreateGeneralDiscountDto): Observable<DiscountValue>;
    ListGeneralDiscountAll(data: {}): Observable<{ items: DiscountValue[] }>;
    GetGeneralDiscount(data: { id: string }): Observable<DiscountValue>;
    listGeneralDiscount(data: { page: number; limit: number }): Observable<{
        items: DiscountValue[];
        totalItems: number;
        currentPage: number;
        totalPages: number;
    }>;
    updateGeneralDiscount(data: { id: string } & UpdateGeneralDiscountDto): Observable<DiscountValue>;
    deleteGeneralDiscount(data: { id: string }): Observable<{}>;
}
@Injectable()
export class GeneralDiscountService {
   private grpcService: IMasterManagementServiceGrpc;
    
      constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
      }
  async CreateGeneralDiscount(dto: CreateGeneralDiscountDto) {
     return await firstValueFrom(this.grpcService.CreateGeneralDiscount(dto));
 
   }
   
   async ListGeneralDiscountAll() {
     const res = await firstValueFrom(this.grpcService.ListGeneralDiscountAll({}));
     return res.items;
   }
 
   async GetGeneralDiscount(id: string) {
     return await firstValueFrom(this.grpcService.GetGeneralDiscount({ id }));
   }
 
   async listGeneralDiscount(pagination: { page: number; limit: number; filters?: Record<string, any>}) {
      const { page, limit, filters = {} } = pagination;
  const res = await firstValueFrom(
    this.grpcService.listGeneralDiscount({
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
   async updateGeneralDiscount(dto: UpdateGeneralDiscountDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralDiscount(dto));
   }
 
   async deleteGeneralDiscount(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralDiscount({ id })
     );
   }
   
 
}
