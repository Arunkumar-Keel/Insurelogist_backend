import { Inject, Injectable } from '@nestjs/common';
import { ApiRegistry } from './interface/api-registry.interface';
import { CreateApiRegistryDto, UpdateApiRegistryDto } from './dto/api-registry.dto';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';


interface IApiEngineServiceGrpc {

  createApiRegistry(data: CreateApiRegistryDto,meta?: Record<string, any>): Observable<ApiRegistry>;
  getApiRegistry(data: { id: string,meta?: Record<string, any> }): Observable<ApiRegistry>;
  updateApiRegistry(data: { id: string,meta?: Record<string, any> } & UpdateApiRegistryDto): Observable<ApiRegistry>;
  deleteApiRegistry(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  listApiRegistry(data: { page: number; limit: number }): Observable<{
      items: ApiRegistry[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;

}
@Injectable()
export class ApiRegistryService {
  private grpcService: IApiEngineServiceGrpc;
     
       constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
     
       onModuleInit() {
         this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
}

async createApiRegistry(dto: CreateApiRegistryDto,meta?: Record<string, any>) {
       const payload = { ...dto, meta };  
     return await firstValueFrom(this.grpcService.createApiRegistry(payload));
   }

    async getApiRegistry(id: string,meta?: Record<string, any>) {
     return await firstValueFrom(this.grpcService.getApiRegistry({ id,meta }));
   }

    async updateApiRegistry(dto: UpdateApiRegistryDto & { id: string }, meta?: any) {
     return await firstValueFrom(this.grpcService.updateApiRegistry({ ...dto, meta }));
   }

    async deleteApiRegistry(dto: DeleteDto,meta?: Record<string, any>) {
       return await firstValueFrom(
         this.grpcService.deleteApiRegistry({ ids: dto.ids,meta }))
     }

 async listApiRegistry(pagination: {
  page: number;
  limit: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const {
    page,
    limit,
    filters = {},
    sortBy = "createdAt",
    sortOrder = "desc",
  } = pagination;

  const payload = {
    page,
    limit,
    sortBy,
    sortOrder,
    filters,
  };

  const res: any = await firstValueFrom(
    this.grpcService.listApiRegistry(payload)
  );

  const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;

  return {
    items: res.items || [],
    total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
  };
}


}