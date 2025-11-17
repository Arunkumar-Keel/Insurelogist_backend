import { Inject, Injectable } from '@nestjs/common';
import { CreateApiOperationDto, UpdateApiOperationDto } from './dto/api-operation.dto';
import { ApiOperationValue } from './interface/api-operation.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';


interface IApiEngineServiceGrpc {

  createApiOperation(data: CreateApiOperationDto,meta?: Record<string, any>): Observable<ApiOperationValue>;
  getApiOperation(data: { id: string,meta?: Record<string, any> }): Observable<ApiOperationValue>;
  updateApiOperation(data: { id: string,meta?: Record<string, any> } & UpdateApiOperationDto): Observable<ApiOperationValue>;
  deleteApiOperation(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  listApiOperation(data: { page: number; limit: number }): Observable<{
      items: ApiOperationValue[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;

}
@Injectable()
export class ApiOperationService {
   private grpcService: IApiEngineServiceGrpc;
      
        constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
      
        onModuleInit() {
          this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
   }
    async createApiOperation(dto: CreateApiOperationDto,meta?: Record<string, any>) {
    const payload = {
       ...dto,
       headersConfig: JSON.stringify(dto.headersConfig), 
       payloadExample: JSON.stringify(dto.payloadExample), 
       meta,
   
     };      return await firstValueFrom(this.grpcService.createApiOperation(payload));
       }
    
        async getApiOperation(id: string,meta?: Record<string, any>) {
         return await firstValueFrom(this.grpcService.getApiOperation({ id,meta }));
       }
    
     async updateApiOperation(dto: UpdateApiOperationDto & { id: string }, meta?: Record<string, any>) {
   const payload = {
       ...dto,
       headersConfig: JSON.stringify(dto.headersConfig), 
       payloadExample: JSON.stringify(dto.payloadExample), 
       meta,
   
     };    
      return await firstValueFrom(this.grpcService.updateApiOperation(payload));
     }
    
        async deleteApiOperation(dto: DeleteDto,meta?: Record<string, any>) {
           return await firstValueFrom(
             this.grpcService.deleteApiOperation({ ids: dto.ids,meta }))
         }
    
      async listApiOperation(pagination: {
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
        this.grpcService.listApiOperation(payload)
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
