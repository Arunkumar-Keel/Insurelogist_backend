import { Inject, Injectable } from '@nestjs/common';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, UpdateKeyValueStoreDto } from './dto/key-value-store.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { KeyValueStore } from './interface/key-value-store';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';


interface IInsurelogistServiceGrpc {

createKeyValueStore(data: CreateKeyValueStoreDto,meta?: Record<string, any>): Observable<KeyValueStore>;
  listKeyValueStore(data: {}): Observable<{ items: KeyValueStore[] }>;
  getKeyValueStore(data: { id: string,meta?: Record<string, any> }): Observable<KeyValueStore>;
  listKeyValueStore(data: { page: number; limit: number }): Observable<{
      items: ListKeyValueStoreDto[];
      totalItems: number;
      currentPage: number;
      totalPages: number;
    }>;
  updateKeyValueStore(data: { id: string,meta?: Record<string, any> } & UpdateKeyValueStoreDto): Observable<KeyValueStore>;
  deleteKeyValueStore(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}

@Injectable()
export class KeyValueStoreService {
  private grpcService: IInsurelogistServiceGrpc;
     
       constructor(@Inject('INSURELOGIST') private readonly client: ClientGrpc) { }
     
       onModuleInit() {
         this.grpcService = this.client.getService<IInsurelogistServiceGrpc>('InsurelogistService');
       }

        async createKeyValueStore(dto: CreateKeyValueStoreDto,meta?: Record<string, any>) {
             const payload = { ...dto, meta };  
            return await firstValueFrom(this.grpcService.createKeyValueStore(payload));
        
          }
          
         
          async getKeyValueStore(id: string,meta?: Record<string, any>) {
            return await firstValueFrom(this.grpcService.getKeyValueStore({ id,meta }));
          }
        
        async listKeyValueStore(pagination: {
         page: number;
         limit: number;
         filters?: Record<string, any>;
         sortBy?: string;
         sortOrder?: "asc" | "desc";
         searchTerm?: string;
         dropdown?: boolean;
       }) {
         const { page, limit, filters = {}, sortBy, sortOrder, searchTerm, dropdown } = pagination;
         const grpcPayload: any = { page, limit, ...filters };
       
         if (sortBy) grpcPayload.sortBy = sortBy;
         if (sortOrder) grpcPayload.sortOrder = sortOrder;
         if (searchTerm) grpcPayload.searchTerm = searchTerm;
         if (dropdown !== undefined) grpcPayload.dropdown = dropdown;
       
         const res: any = await firstValueFrom(
           this.grpcService.listKeyValueStore(grpcPayload)
         );
       
         const total = res.total ?? res.totalItems ?? 0;
         return {
           items: res.items ?? [],
           total,
           currentPage: res.currentPage ?? page,
           totalPages: res.totalPages ?? Math.ceil(total / limit),
           limit,
         };
       }
       
       
          async updateKeyValueStore(dto: UpdateKeyValueStoreDto & { id: string },meta?: any) {
            return await firstValueFrom(this.grpcService.updateKeyValueStore({ ...dto, meta }));
          }
        
          async deleteKeyValueStore(dto: DeleteDto,meta?: Record<string, any>) {
            return await firstValueFrom(
              this.grpcService.deleteKeyValueStore({  ids: dto.ids,meta })
            );
          }
          
}
