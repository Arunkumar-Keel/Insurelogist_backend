import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { CreateFormUiSchemaDto, ListFormUiSchemaDto, UpdateFormUiSchemaDto } from '../dtos/form-ui-schema.dto';
import { FormUiSchema } from '../interface/form-ui-schema.interface';

interface FormUiSchemaGrpc {
  CreateFormUiSchema(
    data: CreateFormUiSchemaDto,
  ): Observable<{ formUiSchema: FormUiSchema }>;

  GetFormUiSchema(
    data: { id: string }
  ): Observable<{ formUiSchema: FormUiSchema }>;

  ListFormUiSchema(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    items: FormUiSchema[];
    total: number;
    currentPage: number;
    totalPages: number;
  }>;

  UpdateFormUiSchema(
    data: UpdateFormUiSchemaDto & { id: string },
  ): Observable<{ formUiSchema: FormUiSchema }>;

  DeleteFormUiSchema(
    data: { ids: string[] },
  ): Observable<any>;
}

@Injectable()
export class FormUiSchemaGatewayService implements OnModuleInit {
  private grpcService: FormUiSchemaGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<FormUiSchemaGrpc>('ApiEngineService');
  }

  async createFormUiSchema(dto: CreateFormUiSchemaDto) {
    const response = await firstValueFrom(this.grpcService.CreateFormUiSchema(dto));
    
    if (!response || !response.formUiSchema) {
      throw new Error('Invalid response from gRPC service');
    }
    
    return response.formUiSchema;
  }

  async getFormUiSchema(id: string) {
    const response = await firstValueFrom(this.grpcService.GetFormUiSchema({ id }));
    
    if (!response || !response.formUiSchema) {
      throw new Error('Invalid response from gRPC service');
    }
    
    return response.formUiSchema;
  }

  async updateFormUiSchema(dto: UpdateFormUiSchemaDto & { id: string }) {
    const response = await firstValueFrom(this.grpcService.UpdateFormUiSchema(dto));
    
    if (!response || !response.formUiSchema) {
      throw new Error('Invalid response from gRPC service');
    }
    
    return response.formUiSchema;
  }

  async listFormUiSchemas(pagination: ListFormUiSchemaDto) {
    const filtersMap: Record<string, string> = {};

    if (pagination.isActive !== undefined) {
      filtersMap.isActive = String(pagination.isActive);
    }

    if (pagination.isDeleted !== undefined) {
      filtersMap.isDeleted = String(pagination.isDeleted);
    }

    if (pagination.blueprintId) {
      filtersMap.blueprintId = pagination.blueprintId;
    }

    if (pagination.version) {
      filtersMap.version = pagination.version;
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
      this.grpcService.ListFormUiSchema(grpcPayload),
    );    
    
    if (!response) {
      return {
        form_ui_schemas: [],
        total_count: 0,
        page: grpcPayload.page,
        page_size: 0,
      };
    }

    return {
      form_ui_schemas: response.items || [],
      total_count: response.total || 0,
      page: response.currentPage || grpcPayload.page,
      page_size: response.totalPages || Math.ceil((response.total || 0) / grpcPayload.limit),
    };
  }

  async deleteFormUiSchemas(dto: { ids: string[] }) {
    const response = await firstValueFrom(
      this.grpcService.DeleteFormUiSchema({ 
        ids: dto.ids
      })
    );
    
    return {
      success: true,
      deletedCount: dto.ids.length,
      failedIds: [],
    };
  }
}
