import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateKeyValueCategoryDto, ListKeyValueCategoryFilterDto, UpdateKeyValueCategoryDto } from './dto/key-value-category.dto';
import { keyValueCategory, ListKeyvalue } from './interface/key-value-category.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { ClientGrpc } from '@nestjs/microservices';

interface ICrmServiceGrpc {

createKeyValueCategory(data: CreateKeyValueCategoryDto,meta?: Record<string, any>): Observable<keyValueCategory>;
  getKeyValueCategory(data: { id: string ,meta?: Record<string, any>}): Observable<keyValueCategory>;
  listKeyValueCategory(data: { page: number; limit: number }): Observable<{
      items: keyValueCategory[];
      total: number;
      currentPage: number;
      page: number;
    }>;
  updateKeyValueCategory(data: { id: string ,meta?: Record<string, any>} & UpdateKeyValueCategoryDto): Observable<keyValueCategory>;
  deleteKeyValueCategory(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}


@Injectable()
export class KeyValueCategoryService {
   private grpcService: ICrmServiceGrpc;
    
      constructor(@Inject('INSURELOGIST') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<ICrmServiceGrpc>('InsurelogistService');
      }
    
   async createKeyValueCategory(dto: CreateKeyValueCategoryDto,meta?: Record<string, any>) {
        const payload = { ...dto, meta };  
       return await firstValueFrom(this.grpcService.createKeyValueCategory(payload));
   
     }
    
   
     async getKeyValueCategory(id: string,meta?: Record<string, any>) {
       return await firstValueFrom(this.grpcService.getKeyValueCategory({ id ,meta}));
     }
    async listKeyValueCategory(pagination: ListKeyvalue) {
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
      this.grpcService.listKeyValueCategory(grpcPayload)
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
  
     async updateKeyValueCategory(dto: UpdateKeyValueCategoryDto & { id: string },meta?: any) {
       return await firstValueFrom(this.grpcService.updateKeyValueCategory({ ...dto, meta }));
     }
   
     async deleteKeyValueCategory(dto:DeleteDto,meta?: Record<string, any>) {
       return await firstValueFrom(
         this.grpcService.deleteKeyValueCategory({ ids: dto.ids,meta })
       );
     }
}
