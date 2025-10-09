import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import {CreateGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto} from './dto/general-key-value-category.dto';
import { GeneralkeyValueCategory } from './interface/general-key-value-category.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createGeneralKeyValueCategory(data: CreateGeneralKeyValueCategoryDto): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategoryAll(data: {}): Observable<{ items: GeneralkeyValueCategory[] }>;
  getGeneralKeyValueCategory(data: { id: string }): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategory(data: { page: number; limit: number }): Observable<{
      items: GeneralkeyValueCategory[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateGeneralKeyValueCategory(data: { id: string } & UpdateGeneralKeyValueCategoryDto): Observable<GeneralkeyValueCategory>;
  deleteGeneralKeyValueCategory(data: { id: string }): Observable<{}>;
}
@Injectable()
export class GeneralKeyValueCategoryService {
   private grpcService: IMasterManagementServiceGrpc;
  
    constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  
    onModuleInit() {
      this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
    }
  
 async createGeneralKeyValueCategory(dto: CreateGeneralKeyValueCategoryDto) {
     return await firstValueFrom(this.grpcService.createGeneralKeyValueCategory(dto));
 
   }
   async listGeneralKeyValueCategoryAll() {
     const res = await firstValueFrom(this.grpcService.listGeneralKeyValueCategoryAll({}));
     return res.items;
   }
 
   async getGeneralKeyValueCategory(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralKeyValueCategory({ id }));
   }
   async listGeneralKeyValueCategory(pagination: { page: number; limit: number }) {
   const { page, limit } = pagination;
    const res = await firstValueFrom(
    this.grpcService.listGeneralKeyValueCategory({
       page,
        limit,
    })
  );
     const total = (res as any).total !== undefined ? (res as any).total : res.totalItems || 0;

  return {
    items: res.items || [],
      total: total,
      currentPage:res.currentPage || page,
      totalPages: res.totalPages || Math.ceil(total / limit),
       limit,
  };
}
   async updateGeneralKeyValueCategory(dto: UpdateGeneralKeyValueCategoryDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralKeyValueCategory(dto));
   }
 
   async deleteGeneralKeyValueCategory(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralKeyValueCategory({ id })
     );
   }
}
