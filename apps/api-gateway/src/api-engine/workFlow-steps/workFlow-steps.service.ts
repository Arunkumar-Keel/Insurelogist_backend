import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowStepDto,
  UpdateWorkflowStepDto,
  DeleteWorkflowStepDto,
  WorkflowStepFilterDto,
} from '../dtos/workFlow-steps.dto';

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

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowStepGrpc>('ApiEngineService');
  }

  async createWorkflowStep(dto: CreateWorkflowStepDto) {
    // Map DTO to proto CreateWorkflowStepRequest (camelCase)
    const request = {
      workflowDictionaryId: dto.workflowDictionaryId,
      stepCode: dto.stepCode,
      stepName: dto.stepName,
      stepType: dto.stepType,
      stepOrder: dto.stepOrder,
      isParallel: dto.isParallel ?? false,
      isOptional: dto.isOptional ?? false,
      isActive: dto.isActive ?? true,
      config: dto.config ? JSON.stringify(dto.config) : undefined,
      schemaId: dto.schemaId,
      created_by: dto.createdBy || 'user001',
    };

    console.log('Sending gRPC request:', request);

    const response = await firstValueFrom(
      this.grpcService.CreateWorkflowStep(request)
    );
    
    console.log('Received gRPC response:', response);
    
    // Response is CreateWorkflowStepResponse with workflow_step field
    return response?.workflow_step || response;
  }

  async getWorkflowStep(id: string) {
    // Map to proto GetWorkflowStepRequest
    const response = await firstValueFrom(
      this.grpcService.GetWorkflowStep({ id })
    );
    
    // Response is GetWorkflowStepResponse with workflow_step field
    return response.workflow_step;
  }

  async updateWorkflowStep(dto: UpdateWorkflowStepDto & { id: string }) {
    // Map DTO to proto UpdateWorkflowStepRequest (camelCase)
    const request: any = { 
      id: dto.id,
      updated_by: dto.updatedBy
    };

    // Only include fields that are being updated (proto uses optional fields)
    if (dto.workflowDictionaryId !== undefined) request.workflowDictionaryId = dto.workflowDictionaryId;
    if (dto.stepCode !== undefined) request.stepCode = dto.stepCode;
    if (dto.stepName !== undefined) request.stepName = dto.stepName;
    if (dto.stepType !== undefined) request.stepType = dto.stepType;
    if (dto.stepOrder !== undefined) request.stepOrder = dto.stepOrder;
    if (dto.isParallel !== undefined) request.isParallel = dto.isParallel;
    if (dto.isOptional !== undefined) request.isOptional = dto.isOptional;
    if (dto.config !== undefined) request.config = JSON.stringify(dto.config);
    if (dto.schemaId !== undefined) request.schemaId = dto.schemaId;
    if (dto.isActive !== undefined) request.isActive = dto.isActive;

    const response = await firstValueFrom(
      this.grpcService.UpdateWorkflowStep(request)
    );
    
    // Response is UpdateWorkflowStepResponse with workflow_step field
    return response.workflow_step;
  }

async listWorkflowSteps(query: WorkflowStepFilterDto) {
  const filters: any = {};

  if (query.workflowDictionaryId) filters.workflowDictionaryId = query.workflowDictionaryId;
  if (query.stepCode) filters.stepCode = query.stepCode;
  if (query.stepType) filters.stepType = query.stepType;
  if (query.stepOrder !== undefined) filters.stepOrder = query.stepOrder;
  if (query.isParallel !== undefined) filters.isParallel = query.isParallel;
  if (query.isOptional !== undefined) filters.isOptional = query.isOptional;
  if (query.schemaId) filters.schemaId = query.schemaId;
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

  console.log('Sending ListWorkflowSteps request:', JSON.stringify(request, null, 2));

  const response = await firstValueFrom(
    this.grpcService.ListWorkflowSteps(request)
  );

  console.log('Received ListWorkflowSteps response:', JSON.stringify(response, null, 2));

  return {
    workflow_steps: response.workflowSteps  || [],
    total_count: response.total_count || 0,
    page: response.page || 1,
    page_size: response.page_size || 0,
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