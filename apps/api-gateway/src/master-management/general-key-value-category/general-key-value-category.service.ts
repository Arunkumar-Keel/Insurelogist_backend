import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import {CreateGeneralKeyValueCategoryDto,DeleteGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto} from './dto/general-key-value-category.dto';
import { GeneralkeyValueCategory } from './interface/general-key-value-category.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { ListGeneralCoverageParams } from '../coverage/interface/general-coverage.interface';

interface IMasterManagementServiceGrpc {

createGeneralKeyValueCategory(data: CreateGeneralKeyValueCategoryDto): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategoryAll(data: {}): Observable<{ items: GeneralkeyValueCategory[] }>;
  getGeneralKeyValueCategory(data: { id: string }): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategory(data: { page: number; limit: number }): Observable<{
      items: GeneralkeyValueCategory[];
      total: number;
      currentPage: number;
      page: number;
    }>;
  updateGeneralKeyValueCategory(data: { id: string } & UpdateGeneralKeyValueCategoryDto): Observable<GeneralkeyValueCategory>;
  deleteGeneralKeyValueCategory(data: { ids: string[] }): Observable<{}>;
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
  
 
   async getGeneralKeyValueCategory(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralKeyValueCategory({ id }));
   }
  async listGeneralKeyValueCategory(pagination: ListGeneralCoverageParams) {
  const {
    page = 1,
    limit = 10,
    filters = {},
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  } = pagination;

  // Build gRPC payload including filters, sorting, search, and dropdown
  const grpcPayload: any = {
    page,
    limit,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
    ...filters, 
  };
  const res = await firstValueFrom(
    this.grpcService.listGeneralKeyValueCategory(grpcPayload)
  );
  const total =  res.total ?? 0;

  return {
    items: res.items || [],
    total: total,
    currentPage: res.currentPage ?? page,
    totalPages: res.page ?? (limit ? Math.ceil(total / limit) : 0),
    limit,
  };
}

   async updateGeneralKeyValueCategory(dto: UpdateGeneralKeyValueCategoryDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralKeyValueCategory(dto));
   }
 
   async deleteGeneralKeyValueCategory(dto:DeleteGeneralKeyValueCategoryDto) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralKeyValueCategory({ ids: dto.ids })
     );
   }
}
