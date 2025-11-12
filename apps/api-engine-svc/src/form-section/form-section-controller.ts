import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FormSectionService } from './form-section-service';
import { CreateFormSectionDto, UpdateFormSectionDto } from '../dtos/form-section.dto';

@Controller('form-section')
export class FormSectionController {
  constructor(private readonly formSectionService: FormSectionService) {}

  @GrpcMethod('MasterManagementService', 'CreateFormSection')
  async createFormSection(data: CreateFormSectionDto & { meta?: any }) {
    const formSection = await this.formSectionService.createFormSection(data);
    return { formSection };
  }

  @GrpcMethod('MasterManagementService', 'GetFormSection')
  async getFormSection(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const formSection = await this.formSectionService.getFormSection(id, meta);
    return { formSection };
  }

  @GrpcMethod('MasterManagementService', 'ListFormSection')
  async listFormSection(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, string>;
  }): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
      filters = {},
    } = payload;

    // Extract filters from the filters map
    const isActive = filters.isActive !== undefined ? filters.isActive === 'true' : undefined;
    const isDeleted = filters.isDeleted !== undefined ? filters.isDeleted === 'false' : false;
    const gProductId = filters.gProductId;
    const name = filters.name;
    const createdBy = filters.createdBy;
    const updatedBy = filters.updatedBy;
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = (filters.sortOrder as 'asc' | 'desc') || 'desc';
    const searchTerm = filters.searchTerm;
    const dropdown = filters.dropdown === 'true';

    const filterObj = {
      isActive,
      isDeleted,
      gProductId,
      name,
      createdBy,
      updatedBy,
    };

    const result = await this.formSectionService.listFormSection(
      page,
      limit,
      filterObj,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );

    return {
      items: result.items,
      total: result.totalItems,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    };
  }

  @GrpcMethod('MasterManagementService', 'UpdateFormSection')
  async updateFormSection(data: { id: string; meta?: any } & UpdateFormSectionDto) {
    const { id, meta, ...dto } = data;
    const formSection = await this.formSectionService.updateFormSection(id, dto, meta);
    return { formSection };
  }

  @GrpcMethod('MasterManagementService', 'DeleteFormSection')
  async deleteFormSection(data: { ids: string[]; meta?: any }) {
    await this.formSectionService.deleteFormSection(data.ids, data.meta);
    return {};
  }

  @GrpcMethod('MasterManagementService', 'SearchFormSection')
  async searchFormSection(payload: {
    page?: number;
    limit?: number;
    search?: string;
    gProductId?: string;
  }) {
    const result = await this.formSectionService.searchFormSection({
      page: payload.page || 1,
      limit: payload.limit || 10,
      search: payload.search,
      gProductId: payload.gProductId,
    });

    return {
      items: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}