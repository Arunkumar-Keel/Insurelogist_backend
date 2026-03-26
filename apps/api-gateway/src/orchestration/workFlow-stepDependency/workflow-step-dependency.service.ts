// workflow-step-dependency.service.ts
import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowStepDependencyDto,
  UpdateWorkflowStepDependencyDto,
  DeleteWorkflowStepDependencyDto,
} from './dto/workflow-StepDependency.dto';

interface WorkflowStepDependencyGrpc {
  CreateWorkflowStepDependency(data: any, meta?: Record<string, any>): Observable<any>;
  GetWorkflowStepDependency(data: any, meta?: Record<string, any>): Observable<any>;
  UpdateWorkflowStepDependency(data: any, meta?: Record<string, any>): Observable<any>;
  ListWorkflowStepDependencies(data: { page: number; limit: number }): Observable<{
    items: any[];
    total: number;
    currentPage: number;
    page: number;
  }>;
  DeleteWorkflowStepDependencies(data: any, meta?: Record<string, any>): Observable<any>;
}

@Injectable()
export class WorkflowStepDependencyService implements OnModuleInit {
  private grpcService: WorkflowStepDependencyGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowStepDependencyGrpc>('OrchestrationService');
  }

  async createWorkflowStepDependency(dto: CreateWorkflowStepDependencyDto, meta?: Record<string, any>) {
    const response = await firstValueFrom(
      this.grpcService.CreateWorkflowStepDependency(dto, meta)
    );
    return response
  }

  async getWorkflowStepDependency(id: string, meta?: Record<string, any>) {
    const response = await firstValueFrom(
      this.grpcService.GetWorkflowStepDependency({ id, meta })
    );

    return response;
  }

  async updateWorkflowStepDependency(dto: UpdateWorkflowStepDependencyDto & { id: string }, meta?: Record<string, any>) {

    const response = await firstValueFrom(
      this.grpcService.UpdateWorkflowStepDependency({ ...dto, meta })
    );

    return response
  }

  async listWorkflowStepDependencies(pagination: {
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
      this.grpcService.ListWorkflowStepDependencies(grpcPayload)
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

  async deleteWorkflowStepDependencies(dto: DeleteWorkflowStepDependencyDto, meta?: Record<string, any>) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowStepDependencies({
        ids: dto.ids,
        meta
      })
    );

    return {
      success: response.success,
      deletedCount: response.deletedCount || response.deleted_count,
      failedIds: response.failedIds || response.failed_ids,
    };
  }
}