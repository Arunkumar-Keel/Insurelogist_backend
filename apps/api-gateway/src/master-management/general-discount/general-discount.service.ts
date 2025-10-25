import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralDiscountDto, UpdateGeneralDiscountDto } from './dto/general-discount.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { DiscountValue } from './interface/general-discount.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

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
    deleteGeneralDiscount(data: { ids: string[] }): Observable<{}>;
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
 
  async listGeneralDiscount(pagination: {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const { page, limit, filters = {}, sortBy, sortOrder, searchTerm, dropdown } = pagination;

  const grpcPayload: any = {
    page,
    limit,
    ...filters,
  };

  if (sortBy) grpcPayload.sortBy = sortBy;
  if (sortOrder) grpcPayload.sortOrder = sortOrder;
  if (searchTerm) grpcPayload.searchTerm = searchTerm;
  if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

  const res: any = await firstValueFrom(this.grpcService.listGeneralDiscount(grpcPayload));

  const total = res.total ?? res.totalItems ?? 0;

  return {
    items: res.items ?? [],
    total,
    currentPage: res.currentPage ?? page,
    totalPages: res.totalPages ?? Math.ceil(total / limit),
    limit,
  };
}

   async updateGeneralDiscount(dto: UpdateGeneralDiscountDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralDiscount(dto));
   }
 
   async deleteGeneralDiscount(dto: DeleteDto) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralDiscount({ids: dto.ids })
     );
   }
   
 
}
