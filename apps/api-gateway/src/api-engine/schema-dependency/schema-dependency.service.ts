import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';
import { SchemaDependency } from './interface/schema-dependency.interface';
import { firstValueFrom, Observable } from 'rxjs';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { ClientGrpc } from '@nestjs/microservices';

interface IApiEngineServiceGrpc {

  createSchemaDependency(data: CreateSchemaDependencyDto): Observable<SchemaDependency>;
  getSchemaDependency(data: { id: string }): Observable<SchemaDependency>;
  updateSchemaDependency(data: { id: string } & UpdateSchemaDependencyDto): Observable<SchemaDependency>;
  deleteSchemaDependency(data: { ids: string[] }): Observable<{}>;
   listSchemaDependency(data: { page: number; limit: number }): Observable<{
      items: SchemaDependency[];
      total: number;
      currentPage: number;
      page: number;
    }>;
}

@Injectable()
export class SchemaDependencyService {
   private grpcService: IApiEngineServiceGrpc;
    
      constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
      }
 async createSchemaDependency(dto: CreateSchemaDependencyDto) {
      return await firstValueFrom(this.grpcService.createSchemaDependency(dto));
    }
  
    async getSchemaDependency(id: string) {
      return await firstValueFrom(this.grpcService.getSchemaDependency({ id }));
    }
  
     async updateSchemaDependency(dto: UpdateSchemaDependencyDto & { id: string }) {
         const payload = {
      ...dto,
    };
        return await firstValueFrom(this.grpcService.updateSchemaDependency(payload));
      }
    
   async deleteSchemaDependency(dto: DeleteDto) {
      return await firstValueFrom(
        this.grpcService.deleteSchemaDependency({ ids: dto.ids })
      );
    }
  
    async listSchemaDependency(pagination: {
      page: number;
      limit: number;
      filters?: Record<string, any>;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
      searchTerm?: string;
      dropdown?: boolean;
    }) {
      const {
        page ,
        limit ,
        filters = {},
        sortBy = "createdAt",
        sortOrder = "desc",
        searchTerm,
        dropdown = false,
      } = pagination;
  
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
        this.grpcService.listSchemaDependency(grpcPayload)
      );
      const total = res.total ?? 0;
      return {
        items: res.items || [],
        total: total,
        currentPage: res.currentPage ?? page,
        totalPages: res.page ?? (limit ? Math.ceil(total / limit) : 0),
        limit,
      };
    }
}
