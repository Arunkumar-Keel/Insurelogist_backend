import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { CreateOrchestrationKeyValueCategoryDto, UpdateOrchestrationKeyValueCategoryDto } from './dto/orchestration-key-value-category.dto';
import { OrchestrationkeyValueCategory } from './interface/orchestration-key-value-category.interface';


interface IOrchestrationServiceGrpc {
  createOrchestrationKeyValueCategory(data: CreateOrchestrationKeyValueCategoryDto,meta?: Record<string, any>): Observable<OrchestrationkeyValueCategory>;
  getOrchestrationKeyValueCategory(data: { id: string ,meta?: Record<string, any>}): Observable<OrchestrationkeyValueCategory>;
  ListOrchestrationKeyValueCategory(data: { page: number; limit: number }): Observable<{
    items: OrchestrationkeyValueCategory[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  updateOrchestrationKeyValueCategory(data: { id: string,meta?: Record<string, any>} & UpdateOrchestrationKeyValueCategoryDto): Observable<OrchestrationkeyValueCategory>;
  deleteOrchestrationKeyValueCategory(data: { ids: string[],meta?: Record<string, any> }): Observable<{}>;
}
@Injectable()
export class OrchestrationKeyValueCategoryService {
  private grpcService: IOrchestrationServiceGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IOrchestrationServiceGrpc>('OrchestrationService');
  }
  async createOrchestrationKeyValueCategory(dto: CreateOrchestrationKeyValueCategoryDto,meta?: Record<string, any>) {
          const payload = { ...dto, meta };  
    return await firstValueFrom(this.grpcService.createOrchestrationKeyValueCategory(payload));

  }


  async getOrchestrationKeyValueCategory(id: string,meta?: Record<string, any>) {
    return await firstValueFrom(this.grpcService.getOrchestrationKeyValueCategory({ id ,meta}));
  }
  async listOrchestrationKeyValueCategory(pagination: {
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
      this.grpcService.ListOrchestrationKeyValueCategory(grpcPayload)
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

  async updateOrchestrationKeyValueCategory(dto: UpdateOrchestrationKeyValueCategoryDto & { id: string },meta?: any) {
    return await firstValueFrom(this.grpcService.updateOrchestrationKeyValueCategory({ ...dto, meta }));
  }

  async deleteOrchestrationKeyValueCategory(dto: DeleteDto,meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteOrchestrationKeyValueCategory({ ids: dto.ids,meta })
    );
  }
}
