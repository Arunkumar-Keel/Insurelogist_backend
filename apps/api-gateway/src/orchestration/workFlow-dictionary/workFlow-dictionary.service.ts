import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowDictionaryDto,
  UpdateWorkflowDictionaryDto,
  DeleteWorkFlowDictionary,
  WorkflowDictionaryFilterDto,
} from './dto/workFlow-dictionary.dto';

interface WorkflowDictionaryGrpc {
  CreateWorkflowDictionary(data: any): Observable<any>;
  GetWorkflowDictionary(data: any): Observable<any>;
  UpdateWorkflowDictionary(data: any): Observable<any>;
  ListWorkflowDictionaries(data: { page: number; limit: number }): Observable<{
          items: any[];
          totalItems: number;
          currentPage: number;
          totalPages: number;
        }>;
  DeleteWorkflowDictionaries(data: any): Observable<any>;
}

@Injectable()
export class WorkflowDictionaryService implements OnModuleInit {
  private grpcService: WorkflowDictionaryGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowDictionaryGrpc>('OrchestrationService');
  }

  async createWorkflowDictionary(dto: CreateWorkflowDictionaryDto) {
    const workflow_dictionary = await firstValueFrom(this.grpcService.CreateWorkflowDictionary(dto));
    return workflow_dictionary;
  }

  async getWorkflowDictionary(id: string) {
    const response = await firstValueFrom(this.grpcService.GetWorkflowDictionary({ id }));
    return response

  }

  async updateWorkflowDictionary(dto: UpdateWorkflowDictionaryDto & { id: string }) {
    const response = await firstValueFrom(this.grpcService.UpdateWorkflowDictionary({ ...dto }));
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
     const res = await firstValueFrom(
      this.grpcService.ListWorkflowDictionaries(grpcPayload)
    );
    const total = res.totalPages ?? 0;
    return {
      items: res.items || [],
      total: total,
      currentPage: res.currentPage ?? page,
      totalPages: res.currentPage ?? (limit ? Math.ceil(total / limit) : 0),
      limit,
    };
  }

  async deleteWorkflowDictionaries(dto: DeleteWorkFlowDictionary) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowDictionaries({
        ids: dto.ids,
      }),
    );

    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }

  private toDto(data: any) {
    return {
      id: data.id,
      code: data.code,
      name: data.name,
      gProductId: data.gProductId,
      gProductName: data.gProductName || null,
      iRegistryId: data.iRegistryId,
      workflowCategoryId: data.workflowCategoryId,
      description: data.description,
      version: data.version,
      effectiveFrom: data.effectiveFrom,
      effectiveTo: data.effectiveTo,
      isActive: data.is_active,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  }
}