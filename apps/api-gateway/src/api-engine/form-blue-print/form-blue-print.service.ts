
import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import {
  CreateFormBlueprintDto,
  UpdateFormBlueprintDto,
  DeleteFormBluePrintDto,
  formbluePrintListDto,
} from '../dtos/form-blue-print.dto';
import { FormBlueprintInterface } from '../interface/form-blue-print.interface';
import { safeJsonParse } from '@app/shared/helpers/json-helper';

interface FormBlueprintGrpc {
  CreateFormBlueprint(
    data: CreateFormBlueprintDto,
  ): Observable<{ formBlueprint: FormBlueprintInterface }>;

  GetFormBlueprint(
    data: { id: string },
  ): Observable<{ formBlueprint: FormBlueprintInterface }>;

  ListFormBlueprints(data: {
    pagination: {
      page: number;
      limit: number;
      filters?: Record<string, string>;
    }
  }): Observable<{
    items: FormBlueprintInterface[];
    total: number;
    page: number;
    limit: number;
  }>;

  UpdateFormBlueprint(
    data: UpdateFormBlueprintDto & { id: string },
  ): Observable<{ form_blueprint: FormBlueprintInterface }>;

  DeleteFormBlueprint(
    data: { ids: string[]; deletedBy?: string },
  ): Observable<{
    success: boolean;
    deleted_count: number;
    failed_ids: string[];
  }>;
}

@Injectable()
export class FormBlueprintService implements OnModuleInit {
  private grpcService: FormBlueprintGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<FormBlueprintGrpc>('ApiEngineService');
  }

  async createFormBlueprint(dto: any) {    
       const grpcPayload: any = {
      ...dto,
      jsonSchema: dto.jsonSchema ? JSON.stringify(dto.jsonSchema) : undefined,
    };
    console.log('grpcPayloadgrpcPayload', grpcPayload);
    
    const response = await firstValueFrom(this.grpcService.CreateFormBlueprint(grpcPayload));    
    console.log('responseresponse', response);
    
    if (!response?.formBlueprint) {
      throw new Error('Invalid response from gRPC service');
    }
    const parseTheData  = this.parseJsonFields(response.formBlueprint);
    console.log('parseTheDataparseTheData', parseTheData);
    return parseTheData
  }

  async getFormBlueprint(id: string) {
    console.log('Client - Get request:', id);
    const response = await firstValueFrom(this.grpcService.GetFormBlueprint({ id }));
    
    if (!response?.formBlueprint) {
      throw new Error('Invalid response from gRPC service');
    }
    return response.formBlueprint;
  }

  async listFormBlueprints(pagination: formbluePrintListDto) {
    const filters: Record<string, string> = {};
    
    if (pagination.isActive !== undefined) {
      filters.isActive = String(pagination.isActive);
    }
    if (pagination.gProductId) {
      filters.gProductId = pagination.gProductId;
    }
    if (pagination.apiCategoryId) {
      filters.apiCategoryId = pagination.apiCategoryId;
    }
    if (pagination.searchTerm) {
      filters.searchTerm = pagination.searchTerm;
    }
    if (pagination.sortBy) {
      filters.sortBy = pagination.sortBy;
    }
    if (pagination.sortOrder) {
      filters.sortOrder = pagination.sortOrder;
    }
    if (pagination.dropdown !== undefined) {
      filters.dropdown = String(pagination.dropdown);
    }

    // ✅ CRITICAL FIX: Wrap in pagination object to match proto
    const grpcPayload = {
      pagination: {
        page: pagination.page || 1,
        limit: pagination.limit || 10,
        filters: filters,
      }
    };

    console.log('Client - List request:', JSON.stringify(grpcPayload, null, 2));

    const response = await firstValueFrom(this.grpcService.ListFormBlueprints(grpcPayload));
    
    console.log('Client - List response:', JSON.stringify(response, null, 2));
    
    if (!response) {
      return {
        form_blueprints: [],
        total_count: 0,
        page: grpcPayload.pagination.page,
        page_size: 0,
      };
    }
    const parsedItems = (response.items || []).map(item => this.parseJsonFields(item));

    // Convert gRPC response (camelCase) to REST response (snake_case)
    return {
      form_blueprints: parsedItems || [],
      total_count: response.total || 0,
      page: response.page || grpcPayload.pagination.page,
      page_size: response.limit || 0,
    };
  }

  async updateFormBlueprint(dto: UpdateFormBlueprintDto & { id: string }) {
    console.log('Client - Update request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(this.grpcService.UpdateFormBlueprint(dto));
    console.log('Client - Update response:', JSON.stringify(response, null, 2));
    
    if (!response?.form_blueprint) {
      throw new Error('Invalid response from gRPC service');
    }
    return response.form_blueprint;
  }

  async deleteFormBlueprints(dto: DeleteFormBluePrintDto) {
    console.log('Client - Delete request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(
      this.grpcService.DeleteFormBlueprint({ 
        ids: dto.ids, 
        deletedBy: 'user001' 
      }),
    );
    console.log('Client - Delete response:', JSON.stringify(response, null, 2));
    
    if (!response) {
      throw new Error('No response from gRPC service');
    }
    
    return {
      success: response.success ?? false,
      deletedCount: response.deleted_count ?? 0,
      failedIds: response.failed_ids ?? [],
    };
  }



    private parseJsonFields(formBluePrint: any): any {
      console.log('formBluePrint recieved to parse' , formBluePrint);
      
    return {
      ...formBluePrint,
      jsonSchema: formBluePrint.jsonSchema 
        ? safeJsonParse(formBluePrint.jsonSchema) 
        : null,
    };
  }
}