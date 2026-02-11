import { Inject, Injectable } from '@nestjs/common';
import { CreateWorkflowBindingDto, UpdateWorkflowBindingDto } from './dto/workflow-binding.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { WorkflowBinding } from './interface/workflow-binding.interface';
import type { ClientGrpc } from '@nestjs/microservices';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

interface IApiEngineServiceGrpc {

    createWorkflowBinding(data: CreateWorkflowBindingDto, meta?: Record<string, any>): Observable<WorkflowBinding>;
    getWorkflowBinding(data: { id: string, meta?: Record<string, any> }): Observable<WorkflowBinding>;
    updateWorkflowBinding(data: { id: string, meta?: Record<string, any> } & UpdateWorkflowBindingDto): Observable<WorkflowBinding>;
    deleteWorkflowBinding(data: { ids: string[], meta?: Record<string, any> }): Observable<{}>;
    listWorkflowBinding(data: { page: number; limit: number }): Observable<{
        items: WorkflowBinding[];
        total: number;
        currentPage: number;
        page: number;
    }>;
    getWorkflowBindingData(data: { bindingTypeId: string }): Observable<{
        items: WorkflowBinding[];
        total: number;
        currentPage: number;
        page: number;
    }>;

}
@Injectable()
export class WorkflowBindingService {
    private grpcService: IApiEngineServiceGrpc;

    constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

    onModuleInit() {
        this.grpcService = this.client.getService<IApiEngineServiceGrpc>('OrchestrationService');
    }


    async createWorkflowBinding(dto: CreateWorkflowBindingDto, meta?: Record<string, any>) {
        const payload = {
            ...dto,
            bindingConfig: JSON.stringify(dto.bindingConfig),
            meta


        };
        return await firstValueFrom(this.grpcService.createWorkflowBinding(payload));
    }

    async getWorkflowBinding(id: string, meta?: Record<string, any>) {
        return await firstValueFrom(this.grpcService.getWorkflowBinding({ id, meta }));
    }

    async updateWorkflowBinding(dto: UpdateWorkflowBindingDto & { id: string }, meta?: Record<string, any>) {
        const payload = {
            ...dto,
            bindingConfig: JSON.stringify(dto.bindingConfig),
            meta
        };
        return await firstValueFrom(this.grpcService.updateWorkflowBinding(payload));
    }

    async deleteWorkflowBinding(dto: DeleteDto, meta?: Record<string, any>) {
        return await firstValueFrom(
            this.grpcService.deleteWorkflowBinding({ ids: dto.ids, meta })
        );
    }

    async listWorkflowBinding(pagination: {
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
            this.grpcService.listWorkflowBinding(grpcPayload)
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

  async getWorkflowBindingData(
  bindingTypeId: string,
  pagination: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  } = {}
) {
  const {
    page = 1,
    limit = 10,
    sortBy = "createdAt",
    sortOrder = "desc",
    searchTerm,
    dropdown = false,
  } = pagination;

  const grpcPayload: any = {
    bindingTypeId,
    page,
    limit,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  };

  const res = await firstValueFrom(this.grpcService.getWorkflowBindingData(grpcPayload));

  const total = res.total ?? 0;
  return {
    items: res.items || [],
    total,
    page: res.page ?? page,
    totalPages: res.page ? Math.ceil(total / limit) : 0,
    limit,
  };
}


}
