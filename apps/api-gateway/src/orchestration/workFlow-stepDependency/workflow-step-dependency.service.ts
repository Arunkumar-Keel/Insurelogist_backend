// workflow-step-dependency.service.ts
import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowStepDependencyDto,
  UpdateWorkflowStepDependencyDto,
  DeleteWorkflowStepDependencyDto,
  WorkflowStepDependencyFilterDto,
} from './dto/workflow-StepDependency.dto';

interface WorkflowStepDependencyGrpc {
  CreateWorkflowStepDependency(data: any): Observable<any>;
  GetWorkflowStepDependency(data: any): Observable<any>;
  UpdateWorkflowStepDependency(data: any): Observable<any>;
  ListWorkflowStepDependencies(data: { page: number; limit: number }): Observable<{
          items: any[];
          total: number;
          currentPage: number;
          page: number;
      }>;
  DeleteWorkflowStepDependencies(data: any): Observable<any>;
}

@Injectable()
export class WorkflowStepDependencyService implements OnModuleInit {
  private grpcService: WorkflowStepDependencyGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowStepDependencyGrpc>('OrchestrationService');
  }

  async createWorkflowStepDependency(dto: CreateWorkflowStepDependencyDto) {
    const response = await firstValueFrom(
      this.grpcService.CreateWorkflowStepDependency(dto)
    );
    return response
  }

  async getWorkflowStepDependency(id: string) {
    const response = await firstValueFrom(
      this.grpcService.GetWorkflowStepDependency({ id })
    );
    
    return response;
  }

  async updateWorkflowStepDependency(dto: UpdateWorkflowStepDependencyDto & { id: string }) {
   
    const response = await firstValueFrom(
      this.grpcService.UpdateWorkflowStepDependency(dto)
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

  async deleteWorkflowStepDependencies(dto: DeleteWorkflowStepDependencyDto) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowStepDependencies({
        ids: dto.ids,
        deleted_by: dto.deletedBy || 'user001',
      })
    );

    return {
      success: response.success,
      deletedCount: response.deletedCount || response.deleted_count,
      failedIds: response.failedIds || response.failed_ids,
    };
  }
}