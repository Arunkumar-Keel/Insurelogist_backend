import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { DiscountValue } from './interface/general-discount.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
  CreateGeneralDiscount(data: CreateGeneralDiscountDto): Observable<DiscountValue>;
    ListGeneralDiscountAll(data: {}): Observable<{ items: DiscountValue[] }>;
    GetGeneralDiscount(data: { id: string }): Observable<DiscountValue>;
    listGeneralDiscount(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: DiscountValue[]; total: number; }>;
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
 
   async listGeneralDiscount(page = 1, limit = 10) {
     return await firstValueFrom(
       this.grpcService.listGeneralDiscount({ page, limit })
     );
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
