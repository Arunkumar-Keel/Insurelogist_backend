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
  ListWorkflowStepDependencies(data: any): Observable<any>;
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

  async listWorkflowStepDependencies(query: WorkflowStepDependencyFilterDto) {
    const filters: any = {};

    if (query.stepId) filters.stepId = query.stepId;
    if (query.dependsOnStepId) filters.dependsOnStepId = query.dependsOnStepId;
    if (query.dependencyType) filters.dependencyType = query.dependencyType;
    if (query.isActive !== undefined) filters.isActive = query.isActive;

    const request = {
      page: query.page || 1,
      limit: query.limit || 10,
      filters: filters,
      sortBy: query.sortBy || undefined,
      sortOrder: query.sortOrder || undefined,
      searchTerm: query.searchTerm || undefined,
      dropdown: query.dropdown || false,
    };

    const response = await firstValueFrom(
      this.grpcService.ListWorkflowStepDependencies(request)
    );

    // Handle camelCase conversion from gRPC
    return {
      workflow_step_dependencies: response.workflowStepDependencies || response.workflow_step_dependencies || [],
      total_count: response.totalCount || response.total_count || 0,
      page: response.page || 1,
      page_size: response.pageSize || response.page_size || 0,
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