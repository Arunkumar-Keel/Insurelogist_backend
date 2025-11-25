import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateWorkflowDictionaryDto,
  UpdateWorkflowDictionaryDto,
  DeleteWorkFlowDictionary,
  WorkflowDictionaryFilterDto,
} from '../dtos/workFlow-dictionary.dto';

interface WorkflowDictionaryGrpc {
  CreateWorkflowDictionary(data: any): Observable<any>;
  GetWorkflowDictionary(data: any): Observable<any>;
  UpdateWorkflowDictionary(data: any): Observable<any>;
  ListWorkflowDictionaries(data: any): Observable<any>;
  DeleteWorkflowDictionaries(data: any): Observable<any>;
}

@Injectable()
export class WorkflowDictionaryService implements OnModuleInit {
  private grpcService: WorkflowDictionaryGrpc;

   constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<WorkflowDictionaryGrpc>('ApiEngineService');
  }

  async createWorkflowDictionary(dto: CreateWorkflowDictionaryDto) {
    console.log('dara recived to client svc', dto);

    const response = await firstValueFrom(this.grpcService.CreateWorkflowDictionary(dto));
    return this.toDto(response.workflow_dictionary);
  }

  async getWorkflowDictionary(id: string) {
    const response = await firstValueFrom(this.grpcService.GetWorkflowDictionary({ id }));
    console.log('get by id :' ,response);
    
    return this.toDto(response.workflow_dictionary);
  }

  async updateWorkflowDictionary(dto: UpdateWorkflowDictionaryDto & { id: string }) {
    const request: any = { id: dto.id };
    if (dto.code !== undefined) request.code = dto.code;
    if (dto.name !== undefined) request.name = dto.name;
    if (dto.gProductId !== undefined) request.g_product_id = dto.gProductId;
    if (dto.iRegistryId !== undefined) request.i_registry_id = dto.iRegistryId;
    if (dto.workflowCategoryId !== undefined) request.workflow_category_id = dto.workflowCategoryId;
    if (dto.description !== undefined) request.description = dto.description;
    if (dto.version !== undefined) request.version = dto.version;
    if (dto.effectiveFrom !== undefined) request.effective_from = dto.effectiveFrom;
    if (dto.effectiveTo !== undefined) request.effective_to = dto.effectiveTo;
    if (dto.isActive !== undefined) request.is_active = dto.isActive;

    const response = await firstValueFrom(this.grpcService.UpdateWorkflowDictionary(request));
    return this.toDto(response.workflow_dictionary);
  }

  async listWorkflowDictionaries(query: WorkflowDictionaryFilterDto) {
    const filters: any = {};
    if (query.code) filters.code = query.code;
    if (query.gProductId) filters.gProductId = query.gProductId;
    if (query.iRegistryId) filters.iRegistryId = query.iRegistryId;
    if (query.workflowCategoryId) filters.workflowCategoryId = query.workflowCategoryId;
    if (query.version) filters.version = query.version;

    const request = {
      page: query.page || 1,
      limit: query.limit || 10,
      filters,
    };

    const response = await firstValueFrom(this.grpcService.ListWorkflowDictionaries(request));
    console.log('responseresponse', response);
    
    return {
      workflow_dictionaries: response.workflowDictionaries?.map((w: any) => this.toDto(w)),
      total_count: response.total_count,
      page: response.page,
      page_size: response.page_size,
    };
  }

  async deleteWorkflowDictionaries(dto: DeleteWorkFlowDictionary) {
    const response = await firstValueFrom(
      this.grpcService.DeleteWorkflowDictionaries({
        ids: dto.ids,
        deleted_by: undefined,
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