import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateFormTemplateDto, UpdateFormTemplateDto } from '../dtos/form-template.dto';
import { FormTemplateService } from './form-template.service';
import { safeJsonParse } from '@app/shared/helpers/json-helper';

@Controller('form-template')
export class FormTemplateController {
  constructor(private readonly formTemplateService: FormTemplateService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormTemplate')
  async createFormTemplate(data: any) {
    
    const dto = this.parseJsonFields(data);
    const formTemplate = await this.formTemplateService.createFormTemplate(dto);
    
    return { 
      formTemplate: this.stringifyJsonFields(formTemplate)
    };
  }

  @GrpcMethod('ApiEngineService', 'GetFormTemplate')
  async getFormTemplate(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const formTemplate = await this.formTemplateService.getFormTemplate(id, meta);
    
    return { 
      formTemplate: this.stringifyJsonFields(formTemplate)
    };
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

    const serializedItems = result.items.map(item => this.stringifyJsonFields(item));

    return {
      items: serializedItems,
      total: result.totalItems,
      currentPage: result.currentPage,
      totalPages: result.totalPages,
    };
  }

  @GrpcMethod('ApiEngineService', 'UpdateFormTemplate')
  async updateFormTemplate(data: { id: string; meta?: any } & any) {
    const { id, meta, ...rest } = data;
    
    const dto = this.parseJsonFields(rest);
    const formTemplate = await this.formTemplateService.updateFormTemplate(id, dto, meta);
    
    return { 
      formTemplate: this.stringifyJsonFields(formTemplate)
    };
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormTemplate')
  async deleteFormTemplate(data: { ids: string[]; meta?: any }) {
    await this.formTemplateService.deleteFormTemplate(data.ids, data.meta);
    return {};
  }

  /**
   * Helper to parse JSON strings to objects (for incoming gRPC data)
   */
  private parseJsonFields(data: any): any {
    return {
      ...data,
      validationRules: data.validationRules ? safeJsonParse(data.validationRules) : null,
      conditionalLogic: data.conditionalLogic ? safeJsonParse(data.conditionalLogic) : null,
    };
  }

  /**
   * Helper to stringify JSON objects (for outgoing gRPC data)
   */
  private stringifyJsonFields(formTemplate: any): any {
    if (!formTemplate) {
      return formTemplate;
    }

    return {
      ...formTemplate,
      validationRules: formTemplate.validationRules 
        ? JSON.stringify(formTemplate.validationRules) 
        : null,
      conditionalLogic: formTemplate.conditionalLogic 
        ? JSON.stringify(formTemplate.conditionalLogic) 
        : null,
    };
  }

  @GrpcMethod('ApiEngineService', 'LoadForm')
  async loadForm(data: any) {
    const response = await this.formTemplateService.loadForm(data, data.meta);
    return response;
  }
}