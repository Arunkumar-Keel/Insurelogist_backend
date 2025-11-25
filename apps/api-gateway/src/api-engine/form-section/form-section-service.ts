import { firstValueFrom, Observable } from 'rxjs';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { FormSection } from '../interface/form-section.interface';
import { 
  CreateFormSectionDto, 
  UpdateFormSectionDto, 
  ListFormSectionDto 
} from '../dtos/form-section.dto';

// ✅ Updated to match proto exactly
interface FormSectionGrpc {
  CreateFormSection(
    data: CreateFormSectionDto,
  ): Observable<{ formSection: FormSection }>;  // proto: FormSection formSection = 1;

  GetFormSection(
    data: { id: string }
  ): Observable<{ formSection: FormSection }>;  // proto: FormSection formSection = 1;

  ListFormSection(data: {
    page: number;
    limit: number;
    filters?: Record<string, string>;
  }): Observable<{
    items: FormSection[];      // proto: repeated FormSection items = 1;
    total: number;             // proto: int32 total = 2;
    currentPage: number;       // proto: int32 currentPage = 3;
    totalPages: number;        // proto: int32 totalPages = 4;
  }>;

  UpdateFormSection(
    data: UpdateFormSectionDto & { id: string },
  ): Observable<{ formSection: FormSection }>;  // proto: FormSection formSection = 1;

  DeleteFormSection(
    data: { ids: string[] },
  ): Observable<any>;  // proto: Empty (returns {})
}

@Injectable()
export class FormSectionService implements OnModuleInit {
  private grpcService: FormSectionGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<FormSectionGrpc>('ApiEngineService');
  }

  async createFormSection(dto: CreateFormSectionDto) {
    const response = await firstValueFrom(this.grpcService.CreateFormSection(dto));
    
    if (!response) {
      throw new Error('No response from gRPC service');
    }
    
    if (!response.formSection) {
      throw new Error('Invalid response from gRPC service - formSection not found');
    }
    
    return response.formSection;
  }

  async getFormSection(id: string) {
    const response = await firstValueFrom(this.grpcService.GetFormSection({ id }));
    
    if (!response) {
      throw new Error('No response from gRPC service');
    }
    
    if (!response.formSection) {
      console.error('Client - Invalid response structure:', response);
      throw new Error('Invalid response structure from gRPC service');
    }
    
    return response.formSection;
  }

  async updateFormSection(dto: UpdateFormSectionDto & { id: string }) {
    const response = await firstValueFrom(this.grpcService.UpdateFormSection(dto));
    
    if (!response) {
      throw new Error('No response from gRPC service');
    }
    
    if (!response.formSection) {
      console.error('Client - Invalid response structure:', response);
      throw new Error('Invalid response from gRPC service');
    }
    
    return response.formSection;
  }

  async listFormSections(pagination: ListFormSectionDto) {
    const filtersMap: Record<string, string> = {};

    if (pagination.isActive !== undefined) {
      filtersMap.isActive = String(pagination.isActive);
    }

    if (pagination.gProductId) {
      filtersMap.gProductId = pagination.gProductId;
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
      this.grpcService.ListFormSection(grpcPayload),
    );    
    
    if (!response) {
      return {
        form_sections: [],
        total_count: 0,
        page: grpcPayload.page,
        page_size: 0,
      };
    }

    return {
      form_sections: response.items || [],
      total_count: response.total || 0,
      page: response.currentPage || grpcPayload.page,
      page_size: response.totalPages || Math.ceil((response.total || 0) / grpcPayload.limit),
    };
  }

  async deleteFormSections(dto: { ids: string[] }) {
    console.log('Client - Delete request:', JSON.stringify(dto, null, 2));
    const response = await firstValueFrom(
      this.grpcService.DeleteFormSection({ 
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