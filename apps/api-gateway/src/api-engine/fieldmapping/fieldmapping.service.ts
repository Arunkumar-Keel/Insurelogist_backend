import { Inject, Injectable } from '@nestjs/common';
import { CreateFieldMappingDto, UpdateFieldMappingDto } from './dto/fieldmapping.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { FieldMapping } from './interface/fieldmapping.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';


interface IApiEngineServiceGrpc {

  createFieldMapping(data: CreateFieldMappingDto): Observable<FieldMapping>;
  getFieldMapping(data: { id: string }): Observable<FieldMapping>;
  updateFieldMapping(data: { id: string } & UpdateFieldMappingDto): Observable<FieldMapping>;
  deleteFieldMapping(data: { ids: string[] }): Observable<{}>;
   listFieldMapping(data: { page: number; limit: number }): Observable<{
      items: FieldMapping[];
      total: number;
      currentPage: number;
      page: number;
    }>;
}
@Injectable()
export class FieldmappingService {
private grpcService: IApiEngineServiceGrpc;

 constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

   onModuleInit() {
     this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
   }
 
 
   async createFieldMapping(dto: CreateFieldMappingDto) {
      const payload = {
   ...dto,
   mappingConfig: dto.mappingConfig ? JSON.stringify(dto.mappingConfig) : JSON.stringify({}),
 
 };
     return await firstValueFrom(this.grpcService.createFieldMapping(payload));
   }
 
   async getFieldMapping(id: string) {
     return await firstValueFrom(this.grpcService.getFieldMapping({ id }));
   }
 
    async updateFieldMapping(dto: UpdateFieldMappingDto & { id: string }) {
        const payload = {
     ...dto,
     mappingConfig: dto.mappingConfig ? JSON.stringify(dto.mappingConfig) : JSON.stringify({}),
   };
       return await firstValueFrom(this.grpcService.updateFieldMapping(payload));
     }
   
  async deleteFieldMapping(dto: DeleteDto) {
     return await firstValueFrom(
       this.grpcService.deleteFieldMapping({ ids: dto.ids })
     );
   }
 
   async listFieldMapping(pagination: {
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
       this.grpcService.listFieldMapping(grpcPayload)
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
