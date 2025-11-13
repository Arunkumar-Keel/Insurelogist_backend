import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaBindingDto, ListSchemaBindingDto, UpdateSchemaBindingDto } from './dto/schema-binding.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { SchemaBinding } from './interface/schema-binding.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

  createSchemaBinding(data: CreateSchemaBindingDto,meta?: Record<string, any>): Observable<SchemaBinding>;
  getSchemaBinding(data: { id: string,meta?: Record<string, any> }): Observable<SchemaBinding>;
  updateSchemaBinding(data: { id: string,meta?: Record<string, any> } & UpdateSchemaBindingDto): Observable<SchemaBinding>;
  deleteSchemaBinding(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  listSchemaBinding(data: { page: number; limit: number }): Observable<{
      items: SchemaBinding[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;

}
@Injectable()
export class SchemaBindingService {
   private grpcService: IApiEngineServiceGrpc;
   
     constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
   
     onModuleInit() {
       this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
}
async createSchemaBinding(dto: CreateSchemaBindingDto,meta?: Record<string, any>) {
       const payload = { ...dto, meta };  
     return await firstValueFrom(this.grpcService.createSchemaBinding(payload));
   }

    async getSchemaBinding(id: string,meta?: Record<string, any>) {
     return await firstValueFrom(this.grpcService.getSchemaBinding({ id,meta }));
   }

    async updateSchemaBinding(dto: UpdateSchemaBindingDto & { id: string }, meta?: any) {
     return await firstValueFrom(this.grpcService.updateSchemaBinding({ ...dto, meta }));
   }

    async deleteSchemaBinding(dto: DeleteDto,meta?: Record<string, any>) {
       return await firstValueFrom(
         this.grpcService.deleteSchemaBinding({ ids: dto.ids,meta }))
     }

  async listSchemaBinding(pagination: {
  page: number;
  limit: number;
  searchTerm?: string;
  dropdown?: boolean;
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
  const { page, limit, filters = {}, sortBy = "createdAt", sortOrder = "desc", ...rest } = pagination;
  const payload = {
    page,
    limit,
    ...filters,
    ...rest,
    sortBy,
    sortOrder,
  };

  const res: any = await firstValueFrom(
    this.grpcService.listSchemaBinding(payload)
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
