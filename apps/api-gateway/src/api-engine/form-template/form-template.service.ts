import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateFormTemplateDto, ListFormTemplateDto, UpdateFormTemplateDto } from '../dtos/form-template.dto';
import { FormTemplate } from '../interface/form-template.interface';
import { safeJsonParse } from '@app/shared/helpers/json-helper';

interface FormTemplateGrpc {
  CreateFormTemplate(
    data: CreateFormTemplateDto,
  ): Observable<{ formTemplate: FormTemplate }>;

  GetFormTemplate(
    data: { id: string }
  ): Observable<{ formTemplate: FormTemplate }>;

  ListFormTemplate(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    items: FormTemplate[];
    total: number;
    currentPage: number;
    totalPages: number;
  }>;

  UpdateFormTemplate(
    data: UpdateFormTemplateDto & { id: string },
  ): Observable<{ formTemplate: FormTemplate }>;

  DeleteFormTemplate(
    data: { ids: string[] },
  ): Observable<any>;
}

@Injectable()
export class FormTemplateGatewayService implements OnModuleInit {
  private grpcService: FormTemplateGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<FormTemplateGrpc>('ApiEngineService');
  }

  async createFormTemplate(dto: CreateFormTemplateDto) {
    console.log('dto received in gateway svc', dto);
    
    // Serialize JSON fields to strings for gRPC
    const grpcPayload: any = {
      ...dto,
      validationRules: dto.validationRules ? JSON.stringify(dto.validationRules) : undefined,
      conditionalLogic: dto.conditionalLogic ? JSON.stringify(dto.conditionalLogic) : undefined,
    };
    
    const response = await firstValueFrom(this.grpcService.CreateFormTemplate(grpcPayload));
    
    if (!response || !response.formTemplate) {
      throw new Error('Invalid response from gRPC service');
    }
    
    return this.parseJsonFields(response.formTemplate);
  }

  async getFormTemplate(id: string) {
    const response = await firstValueFrom(this.grpcService.GetFormTemplate({ id }));
    
    if (!response || !response.formTemplate) {
      throw new Error('Invalid response from gRPC service');
    }
    
    return this.parseJsonFields(response.formTemplate);
  }

  async updateFormTemplate(dto: UpdateFormTemplateDto & { id: string }) {
    // Serialize JSON fields to strings for gRPC
    const grpcPayload: any = {
      ...dto,
      validationRules: dto.validationRules ? JSON.stringify(dto.validationRules) : undefined,
      conditionalLogic: dto.conditionalLogic ? JSON.stringify(dto.conditionalLogic) : undefined,
    };
    
    const response = await firstValueFrom(this.grpcService.UpdateFormTemplate(grpcPayload));
    
    if (!response || !response.formTemplate) {
      throw new Error('Invalid response from gRPC service');
    }
    
    return this.parseJsonFields(response.formTemplate);
  }

  async listFormTemplates(pagination: ListFormTemplateDto) {
    const filtersMap: Record<string, string> = {};

    if (pagination.isActive !== undefined) {
      filtersMap.isActive = String(pagination.isActive);
    }

    if (pagination.blueprintId) {
      filtersMap.blueprintId = pagination.blueprintId;
    }

    if (pagination.uiSchemaId) {
      filtersMap.uiSchemaId = pagination.uiSchemaId;
    }

    if (pagination.name) {
      filtersMap.name = pagination.name;
    }

    if (pagination.createdBy) {
      filtersMap.createdBy = pagination.createdBy;
    }

    if (pagination.updatedBy) {
      filtersMap.updatedBy = pagination.updatedBy;
    }

    if (pagination.sortBy) {
      filtersMap.sortBy = pagination.sortBy;
    }

    if (pagination.sortOrder) {
      filtersMap.sortOrder = pagination.sortOrder;
    }

    if (pagination.searchTerm) {
      filtersMap.searchTerm = pagination.searchTerm;
    }

    if (pagination.dropdown !== undefined) {
      filtersMap.dropdown = String(pagination.dropdown);
    }

    const grpcPayload = {
      page: pagination.page || 1,
      limit: pagination.limit || 10,
      filters: filtersMap,
    };

    const response = await firstValueFrom(
      this.grpcService.ListFormTemplate(grpcPayload),
    );    
    
    if (!response) {
      return {
        form_templates: [],
        total_count: 0,
        page: grpcPayload.page,
        page_size: 0,
      };
    }

    const parsedItems = (response.items || []).map(item => this.parseJsonFields(item));

    return {
      form_templates: parsedItems,
      total_count: response.total || 0,
      page: response.currentPage || grpcPayload.page,
      page_size: response.totalPages || Math.ceil((response.total || 0) / grpcPayload.limit),
    };
  }

  async deleteFormTemplates(dto: { ids: string[] }) {
    const response = await firstValueFrom(
      this.grpcService.DeleteFormTemplate({ 
        ids: dto.ids
      })
    );
    
    return {
      success: true,
      deletedCount: dto.ids.length,
      failedIds: [],
    };
  }

  /**
   * Helper method to parse JSON string fields back to objects
   */
  private parseJsonFields(formTemplate: any): any {
    return {
      ...formTemplate,
      validationRules: formTemplate.validationRules 
        ? safeJsonParse(formTemplate.validationRules) 
        : null,
      conditionalLogic: formTemplate.conditionalLogic 
        ? safeJsonParse(formTemplate.conditionalLogic) 
        : null,
    };
  }
}