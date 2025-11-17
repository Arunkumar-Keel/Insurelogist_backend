import { Inject, Injectable } from '@nestjs/common';
import { CreateApiEndPointDto, UpdateApiEndPointDto } from './dto/api-endpoint.dto';
import { ApiEndPoint } from './interface/api-endpoints.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

  createApiEndPoint(data: CreateApiEndPointDto,meta?: Record<string, any>): Observable<ApiEndPoint>;
  getApiEndPoint(data: { id: string,meta?: Record<string, any> }): Observable<ApiEndPoint>;
  updateApiEndPoint(data: { id: string,meta?: Record<string, any> } & UpdateApiEndPointDto): Observable<ApiEndPoint>;
  deleteApiEndPoint(data: { ids: string[] ,meta?: Record<string, any>}): Observable<{}>;
  listApiEndPoint(data: { page: number; limit: number }): Observable<{
      items: ApiEndPoint[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;

}
@Injectable()
export class ApiEndpointsService {
  private grpcService: IApiEngineServiceGrpc;
    
      constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
    
      onModuleInit() {
        this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
 }


 async createApiEndPoint(dto: CreateApiEndPointDto,meta?: Record<string, any>) {
 const payload = {
    ...dto,
    operationsConfig: JSON.stringify(dto.operationsConfig), 
    authConfig: JSON.stringify(dto.authConfig), 
    rateLimitConfig: JSON.stringify(dto.rateLimitConfig), 
    retryPolicy: JSON.stringify(dto.retryPolicy), 
    meta,

  };      return await firstValueFrom(this.grpcService.createApiEndPoint(payload));
    }
 
     async getApiEndPoint(id: string,meta?: Record<string, any>) {
      return await firstValueFrom(this.grpcService.getApiEndPoint({ id,meta }));
    }
 
  async updateApiEndPoint(dto: UpdateApiEndPointDto & { id: string }, meta?: Record<string, any>) {
const payload = {
    ...dto,
    operationsConfig: JSON.stringify(dto.operationsConfig), 
    authConfig: JSON.stringify(dto.authConfig), 
    rateLimitConfig: JSON.stringify(dto.rateLimitConfig), 
    retryPolicy: JSON.stringify(dto.retryPolicy), 
    meta,

  };    
   return await firstValueFrom(this.grpcService.updateApiEndPoint(payload));
  }
 
     async deleteApiEndPoint(dto: DeleteDto,meta?: Record<string, any>) {
        return await firstValueFrom(
          this.grpcService.deleteApiEndPoint({ ids: dto.ids,meta }))
      }
 
   async listApiEndPoint(pagination: {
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
     this.grpcService.listApiEndPoint(payload)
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
