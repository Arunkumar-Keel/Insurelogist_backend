import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateFormTemplateDto, UpdateFormTemplateDto } from '../dtos/form-template.dto';
import { FormTemplateService } from './form-template.service';

@Controller('form-template')
export class FormTemplateController {
  constructor(private readonly formTemplateService: FormTemplateService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormTemplate')
  async createFormTemplate(data: CreateFormTemplateDto & { meta?: any }) {
    const formTemplate = await this.formTemplateService.createFormTemplate(data);
    return { formTemplate };
  }

  @GrpcMethod('ApiEngineService', 'GetFormTemplate')
  async getFormTemplate(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const formTemplate = await this.formTemplateService.getFormTemplate(id, meta);
    return { formTemplate };
  }

  @GrpcMethod('ApiEngineService', 'ListFormTemplate')
  async listFormTemplate(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, string>;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
    } = payload;

    const isActive = filters.isActive !== undefined ? filters.isActive === 'true' : undefined;
    const isDeleted = filters.isDeleted !== undefined ? filters.isDeleted === 'false' : false;
    const blueprintId = filters.blueprintId;
    const uiSchemaId = filters.uiSchemaId;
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
      blueprintId,
      uiSchemaId,
      name,
      createdBy,
      updatedBy,
    };

    const result = await this.formTemplateService.listFormTemplate(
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

  @GrpcMethod('ApiEngineService', 'UpdateFormTemplate')
  async updateFormTemplate(data: { id: string; meta?: any } & UpdateFormTemplateDto) {
    const { id, meta, ...dto } = data;
    const formTemplate = await this.formTemplateService.updateFormTemplate(id, dto, meta);
    return { formTemplate };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormTemplate')
  async deleteFormTemplate(data: { ids: string[]; meta?: any }) {
    await this.formTemplateService.deleteFormTemplate(data.ids, data.meta);
    return {};
  }
}
