import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateFormUiSchemaDto, UpdateFormUiSchemaDto } from '../dtos/form-ui-schema.dto';
import { FormUiSchemaService } from './form-ui-schema.service';

@Controller('form-ui-schema')
export class FormUiSchemaController {
  constructor(private readonly formUiSchemaService: FormUiSchemaService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormUiSchema')
  async createFormUiSchema(data: CreateFormUiSchemaDto & { meta?: any }) {
    const formUiSchema = await this.formUiSchemaService.createFormUiSchema(data);
    return { formUiSchema };
  }

  @GrpcMethod('ApiEngineService', 'GetFormUiSchema')
  async getFormUiSchema(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const formUiSchema = await this.formUiSchemaService.getFormUiSchema(id, meta);
    return { formUiSchema };
  }

  @GrpcMethod('ApiEngineService', 'ListFormUiSchema')
  async listFormUiSchema(payload: {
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
    const version = filters.version;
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
      version,
      createdBy,
      updatedBy,
    };

    const result = await this.formUiSchemaService.listFormUiSchema(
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

  @GrpcMethod('ApiEngineService', 'UpdateFormUiSchema')
  async updateFormUiSchema(data: { id: string; meta?: any } & UpdateFormUiSchemaDto) {
    const { id, meta, ...dto } = data;
    const formUiSchema = await this.formUiSchemaService.updateFormUiSchema(id, dto, meta);
    return { formUiSchema };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormUiSchema')
  async deleteFormUiSchema(data: { ids: string[]; meta?: any }) {
    await this.formUiSchemaService.deleteFormUiSchema(data.ids, data.meta);
    return {};
  }
}