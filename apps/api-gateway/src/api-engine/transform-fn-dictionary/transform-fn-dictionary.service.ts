import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { transformFnDictionary } from './interface/transform-fn-dictionary.interface';
import type { ClientGrpc } from '@nestjs/microservices';


interface IApiEngineServiceGrpc {
   getTransformFnDictionary(data: { id: string ,meta?: Record<string, any>}): Observable<transformFnDictionary>;
    listTransformFnDictionary(data: { page: number; limit: number }): Observable<{
       items: transformFnDictionary[];
       total: number;
       currentPage: number;
       page: number;
     }>;
   }

@Injectable()
export class TransformFnDictionaryService {
   private grpcService: IApiEngineServiceGrpc;
  
    constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
  
    onModuleInit() {
      this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
    }
  
  
  async getTransformFnDictionary(id: string,meta?: Record<string, any>) {
      return await firstValueFrom(this.grpcService.getTransformFnDictionary({ id,meta}));
    }

     async listTransformFnDictionary(pagination: {
    page: number;
    limit: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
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
     const res =  await firstValueFrom(this.grpcService.listTransformFnDictionary(grpcPayload));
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
