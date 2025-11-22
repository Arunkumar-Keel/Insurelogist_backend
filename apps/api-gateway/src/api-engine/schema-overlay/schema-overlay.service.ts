import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaOverlayDto, UpdateSchemaOverlayDto } from './dto/schema-overlay.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { SchemaOverlay } from './interface/schemaoverlay.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {
    createSchemaOverlay(data: CreateSchemaOverlayDto): Observable<SchemaOverlay>;
   getSchemaOverlay(data: { id: string }): Observable<SchemaOverlay>;
    listSchemaOverlay(data: { page: number; limit: number }): Observable<{
      items: SchemaOverlay[];
      total: number;
      currentPage: number;
      page: number;
    }>;
    updateSchemaOverlay(data: { id: string } & UpdateSchemaOverlayDto): Observable<SchemaOverlay>;
    deleteSchemaOverlay(data: { ids: string[] }): Observable<{}>;
}
@Injectable()
export class SchemaOverlayService {
 private grpcService: IApiEngineServiceGrpc;
 
   constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
 
   onModuleInit() {
     this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
   }

   async createSchemaOverlay(dto: CreateSchemaOverlayDto) {
    const payload = {
    ...dto,
    overlaySchema: JSON.stringify(dto.overlaySchema), 
    

  };  
    return await firstValueFrom(this.grpcService.createSchemaOverlay(payload));
   
     }

     async getSchemaOverlay(id: string) {
         return await firstValueFrom(this.grpcService.getSchemaOverlay({ id }));
       }
       async listSchemaOverlay(pagination: {
         page: number;
         limit: number;
         filters?: Record<string, any>;
         sortBy?: string;
         sortOrder?: "asc" | "desc";
         searchTerm?: string;
         dropdown?: boolean;
       }) {
         const {
           page = 1,
           limit = 10,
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
           this.grpcService.listSchemaOverlay(grpcPayload)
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
     
       async updateSchemaOverlay(dto: UpdateSchemaOverlayDto & { id: string }) {
          const payload = {
       ...dto,
       overlaySchema: JSON.stringify(dto.overlaySchema), 
   
     };    
         return await firstValueFrom(this.grpcService.updateSchemaOverlay(payload));
       }
     
       async deleteSchemaOverlay(dto: DeleteDto) {
         return await firstValueFrom(
           this.grpcService.deleteSchemaOverlay({ ids: dto.ids })
         );
       }
}
