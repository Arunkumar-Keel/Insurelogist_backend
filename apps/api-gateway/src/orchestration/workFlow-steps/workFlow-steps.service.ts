import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowStepDto,
  UpdateWorkflowStepDto,
  DeleteWorkflowStepDto,
} from './dto/workFlow-steps.dto';

interface WorkflowStepGrpc {
  CreateWorkflowStep(data: any, meta?: Record<string, any>): Observable<any>;
  GetWorkflowStep(data: any, meta?: Record<string, any>): Observable<any>;
  UpdateWorkflowStep(data: any, meta?: Record<string, any>): Observable<any>;
  ListWorkflowSteps(data: { page: number; limit: number }): Observable<{
    items: any[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  DeleteWorkflowSteps(data: any, meta?: Record<string, any>): Observable<any>;
}

@Injectable()
export class WorkflowStepService implements OnModuleInit {
  private grpcService: WorkflowStepGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowStepGrpc>('OrchestrationService');
  }

  async createWorkflowStep(dto: CreateWorkflowStepDto, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      config: JSON.stringify(dto.config),
      meta
    };

    return await firstValueFrom(
      this.grpcService.CreateWorkflowStep(payload)
    );


  }

  async getWorkflowStep(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.GetWorkflowStep({ id, meta })
    );
  }

  async updateWorkflowStep(dto: UpdateWorkflowStepDto & { id: string }, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      config: JSON.stringify(dto.config),
      meta
    };
    const response = await firstValueFrom(
      this.grpcService.UpdateWorkflowStep(payload)
    );
    return response;
  }

  async listWorkflowSteps(pagination: {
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
      this.grpcService.ListWorkflowSteps(grpcPayload)
    );
    const total = res.total ?? res.totalItems ?? res.items?.length ?? 0;
    return {
      items: res.items || [],
      total,
      currentPage: res.currentPage ?? page,
      totalPages: res.totalPages ?? (limit ? Math.ceil(res.totalItems / limit) : 0),
      limit,
    };
  }


  async deleteWorkflowSteps(dto: DeleteWorkflowStepDto, meta?: Record<string, any>) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowSteps({
        ids: dto.ids,
        meta
      })
    );

    // Response is DeleteWorkflowStepsResponse
    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }
}