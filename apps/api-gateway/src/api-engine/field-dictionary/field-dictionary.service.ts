import { Inject, Injectable } from '@nestjs/common';
import { FieldDictionaryDto, UpdateFieldDictionaryDto } from './dto/field-dictionary.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { FieldDictionary } from './interface/field-dictionary.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

  createFieldDictionary(data: FieldDictionaryDto): Observable<FieldDictionary>;
  getFieldDictionary(data: { id: string }): Observable<FieldDictionary>;
  updateFieldDictionary(data: { id: string } & UpdateFieldDictionaryDto): Observable<FieldDictionary>;
  deleteFieldDictionary(data: { ids: string[] }): Observable<{}>;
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


  async createFieldDictionary(dto: FieldDictionaryDto) {
     const payload = {
  ...dto,
  constraints: dto.constraints ? JSON.stringify(dto.constraints) : JSON.stringify({}),
   widgetOptions: dto.widgetOptions ? JSON.stringify(dto.widgetOptions) : JSON.stringify({}),

};
    return await firstValueFrom(this.grpcService.createFieldDictionary(payload));
  }

  async getFieldDictionary(id: string) {
    return await firstValueFrom(this.grpcService.getFieldDictionary({ id }));
  }

   async updateFieldDictionary(dto: UpdateFieldDictionaryDto & { id: string }) {
       const payload = {
    ...dto,
    constraints: dto.constraints ? JSON.stringify(dto.constraints) : JSON.stringify({}),
  };
      return await firstValueFrom(this.grpcService.updateFieldDictionary(payload));
    }
  
 async deleteFieldDictionary(dto: DeleteDto) {
    return await firstValueFrom(
      this.grpcService.deleteFieldDictionary({ ids: dto.ids })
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
