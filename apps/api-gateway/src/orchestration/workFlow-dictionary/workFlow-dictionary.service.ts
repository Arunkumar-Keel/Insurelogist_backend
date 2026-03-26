import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowDictionaryDto,
  UpdateWorkflowDictionaryDto,
  DeleteWorkFlowDictionary,
} from './dto/workFlow-dictionary.dto';

interface WorkflowDictionaryGrpc {
  CreateWorkflowDictionary(data: any, meta?: Record<string, any>): Observable<any>;
  GetWorkflowDictionary(data: any, meta?: Record<string, any>): Observable<any>;
  UpdateWorkflowDictionary(data: any, meta?: Record<string, any>): Observable<any>;
  ListWorkflowDictionaries(data: { page: number; limit: number }): Observable<{
    items: any[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  DeleteWorkflowDictionaries(data: any, meta?: Record<string, any>): Observable<any>;
}

@Injectable()
export class WorkflowDictionaryService implements OnModuleInit {
  private grpcService: WorkflowDictionaryGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowDictionaryGrpc>('OrchestrationService');
  }

  async createWorkflowDictionary(dto: CreateWorkflowDictionaryDto, meta?: Record<string, any>) {
    const workflow_dictionary = await firstValueFrom(this.grpcService.CreateWorkflowDictionary(dto, meta));
    return workflow_dictionary;
  }

  async getWorkflowDictionary(id: string, meta?: Record<string, any>) {
    const response = await firstValueFrom(this.grpcService.GetWorkflowDictionary({ id, meta }));
    return response

  }

  async updateWorkflowDictionary(dto: UpdateWorkflowDictionaryDto & { id: string }, meta?: Record<string, any>) {
    const response = await firstValueFrom(this.grpcService.UpdateWorkflowDictionary({ ...dto, meta }));
    return response
  }

  async listWorkflowDictionaries(pagination: {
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
    const res: any = await firstValueFrom(
      this.grpcService.ListWorkflowDictionaries(grpcPayload)
    );
    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage ?? page,
      totalPages: res.currentPage ?? (limit ? Math.ceil(total / limit) : 0),
      limit,
    };
  }

  async deleteWorkflowDictionaries(dto: DeleteWorkFlowDictionary, meta?: Record<string, any>) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowDictionaries({
        ids: dto.ids,
        meta
      }),
    );

    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }


}