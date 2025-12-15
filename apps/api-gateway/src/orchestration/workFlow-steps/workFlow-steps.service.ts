import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowStepDto,
  UpdateWorkflowStepDto,
  DeleteWorkflowStepDto,
} from './dto/workFlow-steps.dto';

interface WorkflowStepGrpc {
  CreateWorkflowStep(data: any): Observable<any>;
  GetWorkflowStep(data: any): Observable<any>;
  UpdateWorkflowStep(data: any): Observable<any>;
   ListWorkflowSteps(data: { page: number; limit: number }): Observable<{
          items: any[];
          totalItems: number;
          currentPage: number;
          totalPages: number;
        }>;
  DeleteWorkflowSteps(data: any): Observable<any>;
}

@Injectable()
export class WorkflowStepService implements OnModuleInit {
  private grpcService: WorkflowStepGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowStepGrpc>('OrchestrationService');
  }

  async createWorkflowStep(dto: CreateWorkflowStepDto) {
      const payload = {
            ...dto,
            config: JSON.stringify(dto.config),
      };

    return await firstValueFrom(
      this.grpcService.CreateWorkflowStep(payload)
    );
    
    
  }

  async getWorkflowStep(id: string) {
    return  await firstValueFrom(
      this.grpcService.GetWorkflowStep({ id })
    );
  }

  async updateWorkflowStep(dto: UpdateWorkflowStepDto & { id: string }) {
    const payload = {
            ...dto,
            config: JSON.stringify(dto.config),
            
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
  const res = await firstValueFrom(
    this.grpcService.ListWorkflowSteps(grpcPayload)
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


  async deleteWorkflowSteps(dto: DeleteWorkflowStepDto) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowSteps({
        ids: dto.ids,
        deleted_by: dto.deletedBy || 'user001',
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