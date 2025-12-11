import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowStepDto,
  UpdateWorkflowStepDto,
  DeleteWorkflowStepDto,
  WorkflowStepFilterDto,
} from './dto/workFlow-steps.dto';

interface WorkflowStepGrpc {
  CreateWorkflowStep(data: any): Observable<any>;
  GetWorkflowStep(data: any): Observable<any>;
  UpdateWorkflowStep(data: any): Observable<any>;
  ListWorkflowSteps(data: any): Observable<any>;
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

async listWorkflowSteps(query: WorkflowStepFilterDto) {
  const filters: any = {};

  if (query.workflowDictionaryId) filters.workflowDictionaryId = query.workflowDictionaryId;
  if (query.stepCode) filters.stepCode = query.stepCode;
  if (query.stepTypeId) filters.stepType = query.stepTypeId;
  if (query.stepOrder !== undefined) filters.stepOrder = query.stepOrder;
  if (query.isParallel !== undefined) filters.isParallel = query.isParallel;
  if (query.isOptional !== undefined) filters.isOptional = query.isOptional;
  if (query.schemaId) filters.schemaId = query.schemaId;
  if (query.isActive !== undefined) filters.isActive = query.isActive;

  const request = {
    page: query.page || 1,
    limit: query.limit || 10,
    filters,  // must match proto exactly
    sortBy: query.sortBy || undefined,
    sortOrder: query.sortOrder || undefined,
    searchTerm: query.searchTerm || undefined,
    dropdown: query.dropdown || false,
  };

  // Call gRPC properly
  const grpcResponse = await firstValueFrom(
    this.grpcService.ListWorkflowSteps(request)
  );

  console.log(grpcResponse, "GRPC RESPONSE"); // check what you get

  return {
    workflow_steps: grpcResponse.workflow_steps || [],
    total_count: grpcResponse.total_count || 0,
    page: grpcResponse.page || 1,
    page_size: grpcResponse.page_size || 0,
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