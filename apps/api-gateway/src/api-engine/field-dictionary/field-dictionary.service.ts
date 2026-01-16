import { Inject, Injectable } from '@nestjs/common';
import { FieldDictionaryDto, UpdateFieldDictionaryDto } from './dto/field-dictionary.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { FieldDictionary } from './interface/field-dictionary.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

  createFieldDictionary(data: FieldDictionaryDto,meta?: Record<string, any>): Observable<FieldDictionary>;
  getFieldDictionary(data: { id: string,meta?: Record<string, any> }): Observable<FieldDictionary>;
  updateFieldDictionary(data: { id: string ,meta?: Record<string, any>} & UpdateFieldDictionaryDto): Observable<FieldDictionary>;
  deleteFieldDictionary(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
   listFieldDictionary(data: { page: number; limit: number }): Observable<{
      items: FieldDictionary[];
      total: number;
      currentPage: number;
      page: number;
    }>;
}
@Injectable()
export class FieldDictionaryService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }


  async createFieldDictionary(dto: FieldDictionaryDto,meta?: Record<string, any>) {
     const payload = {
  ...dto,
  constraints: JSON.stringify(dto.constraints || {}),
  widgetOptions: JSON.stringify(dto.widgetOptions || {}),
  dataSourceConfig:JSON.stringify(dto.dataSourceConfig || {}),
 meta

};
    return await firstValueFrom(this.grpcService.createFieldDictionary(payload));
  }

  async getFieldDictionary(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getFieldDictionary({ id,meta }));
  }

   async updateFieldDictionary(dto: UpdateFieldDictionaryDto & { id: string },meta?: Record<string, any>) {
       const payload = {
    ...dto,
      constraints: JSON.stringify(dto.constraints), 
       widgetOptions: JSON.stringify(dto.widgetOptions),
        dataSourceConfig:JSON.stringify(dto.dataSourceConfig || {}),

    meta
  };
      return await firstValueFrom(this.grpcService.updateFieldDictionary(payload));
    }
  
 async deleteFieldDictionary(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteFieldDictionary({ ids: dto.ids,meta })
    );
  }

  async listFieldDictionary(pagination: {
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
      this.grpcService.listFieldDictionary(grpcPayload)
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
