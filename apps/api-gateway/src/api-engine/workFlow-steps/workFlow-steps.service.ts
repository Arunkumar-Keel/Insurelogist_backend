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
  GetWorkflowDictionary(data: any): Observable<any>;
}

@Injectable()
export class WorkflowStepService implements OnModuleInit {
  private grpcService: WorkflowStepGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowStepGrpc>('ApiEngineService');
  }

  async createWorkflowStep(dto: CreateWorkflowStepDto) {

    const request = {
      workflow_dictionary_id: dto.workflowDictionaryId,
      step_code: dto.stepCode,
      step_name: dto.stepName,
      step_type: dto.stepType,
      step_order: dto.stepOrder,
      is_parallel: dto.isParallel ?? false,
      is_optional: dto.isOptional ?? false,
      config: dto.config ? JSON.stringify(dto.config) : null,
      schema_id: dto.schemaId || null,
      is_active: dto.isActive ?? true,
      created_by: dto.createdBy || 'user001',
    };

    const response = await firstValueFrom(
      this.grpcService.CreateWorkflowStep(request)
    );
    return this.toDto(response.workflow_step);
  }

  async getWorkflowStep(id: string) {
    const response = await firstValueFrom(
      this.grpcService.GetWorkflowStep({ id })
    );
    return this.toDto(response.workflow_step);
  }

  async updateWorkflowStep(dto: UpdateWorkflowStepDto & { id: string }) {
    const request: any = { 
      id: dto.id,
      updated_by: dto.updatedBy || undefined
    };

    if (dto.workflowDictionaryId !== undefined) {
      request.workflow_dictionary_id = dto.workflowDictionaryId;
    }
    if (dto.stepCode !== undefined) request.step_code = dto.stepCode;
    if (dto.stepName !== undefined) request.step_name = dto.stepName;
    if (dto.stepType !== undefined) request.step_type = dto.stepType;
    if (dto.stepOrder !== undefined) request.step_order = dto.stepOrder;
    if (dto.isParallel !== undefined) request.is_parallel = dto.isParallel;
    if (dto.isOptional !== undefined) request.is_optional = dto.isOptional;
    if (dto.config !== undefined) {
      request.config = dto.config ? JSON.stringify(dto.config) : null;
    }
    if (dto.schemaId !== undefined) request.schema_id = dto.schemaId;
    if (dto.isActive !== undefined) request.is_active = dto.isActive;

    const response = await firstValueFrom(
      this.grpcService.UpdateWorkflowStep(request)
    );
    return this.toDto(response.workflow_step);
  }

  async listWorkflowSteps(query: WorkflowStepFilterDto) {
    const filters: any = {};

    if (query.workflowDictionaryId) {
      filters.workflowDictionaryId = query.workflowDictionaryId;
    }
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
      filters,
    };

    const response = await firstValueFrom(
      this.grpcService.ListWorkflowSteps(request)
    );

    return {
      workflow_steps: await Promise.all(
        (response.workflow_steps || []).map((step: any) => this.toDto(step))
      ),
      total_count: response.total_count,
      page: response.page,
      page_size: response.page_size,
    };
  }

  async deleteWorkflowSteps(dto: DeleteWorkflowStepDto) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowSteps({
        ids: dto.ids,
        deleted_by: dto.deletedBy || 'user001',
      })
    );

    return {
      success: response.success,
      deletedCount: response.deleted_count,
      failedIds: response.failed_ids,
    };
  }

  private async toDto(data: any) {
    let workflowDictionaryData = null;

    if (data.workflow_dictionary_id) {
      try {
        const dictionaryResponse = await firstValueFrom(
          this.grpcService.GetWorkflowDictionary({ id: data.workflow_dictionary_id })
        );
        workflowDictionaryData = dictionaryResponse?.workflow_dictionary || null;
      } catch (error) {
        console.error('Error fetching workflow dictionary:', error);
      }
    }

    return {
      id: data.id,
      workflowDictionaryId: data.workflow_dictionary_id,
      workflowDictionaryData: workflowDictionaryData,
      stepCode: data.step_code,
      stepName: data.step_name,
      stepType: data.step_type,
      stepOrder: data.step_order,
      isParallel: data.is_parallel,
      isOptional: data.is_optional,
      config: data.config ? (typeof data.config === 'string' ? JSON.parse(data.config) : data.config) : null,
      schemaId: data.schema_id,
      isActive: data.is_active,
      isDeleted: data.is_deleted,
      createdBy: data.created_by,
      updatedBy: data.updated_by,
      deletedBy: data.deleted_by,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      deletedAt: data.deleted_at,
    };
  }
}