import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { FormBindingService } from './form-binding.service';
import { CreateFormBindingDto, Environment, UpdateFormBindingDto } from '../dtos/form-binding.dto';

@Controller('form-binding')
export class FormBindingController {
  constructor(private readonly formBindingService: FormBindingService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormBinding')
  async createFormBinding(data: CreateFormBindingDto & { meta?: any }) {
    const response = await this.formBindingService.createFormBinding(data);
    return response;
  }

  @GrpcMethod('ApiEngineService', 'GetFormBinding')
  async getFormBinding(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const response = await this.formBindingService.getFormBinding(id, meta);
    return response;
  }

  @GrpcMethod('ApiEngineService', 'ListFormBinding')
  async listFormBinding(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, string>;
  }) {
    const { page = 1, limit = 10, filters = {} } = payload;

    const isActive = filters.isActive !== undefined ? filters.isActive === 'true' : undefined;
    const isDeleted = filters.isDeleted !== undefined ? filters.isDeleted === 'false' : false;
    const templateId = filters.templateId;
    const workflowStepId = filters.workflowStepId;
    const iRegistryId = filters.iRegistryId;
    const environment = filters.environment as Environment;
    const bindingKey = filters.bindingKey;
    const createdBy = filters.createdBy;
    const updatedBy = filters.updatedBy;
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = (filters.sortOrder as 'asc' | 'desc') || 'desc';
    const searchTerm = filters.searchTerm;
    const dropdown = filters.dropdown === 'true';

    const filterObj = {
      isActive,
      isDeleted,
      templateId,
      workflowStepId,
      iRegistryId,
      environment,
      bindingKey,
      createdBy,
      updatedBy,
    };

    const response = await this.formBindingService.listFormBinding(
      page,
      limit,
      filterObj,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );

    return response;
  }

  @GrpcMethod('ApiEngineService', 'UpdateFormBinding')
  async updateFormBinding(data: { id: string; meta?: any } & UpdateFormBindingDto) {
    const { id, meta, ...dto } = data;
    const response = await this.formBindingService.updateFormBinding(id, dto, meta);
    return response;
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormBinding')
  async deleteFormBinding(data: { ids: string[]; meta?: any }) {
    const response = await this.formBindingService.deleteFormBinding(data.ids, data.meta);
    return response;
  }

  @GrpcMethod('ApiEngineService', 'RestoreFormBinding')
  async restoreFormBinding(data: { ids: string[]; meta?: any }) {
    const response = await this.formBindingService.restoreFormBinding(data.ids, data.meta);
    return response;
  }
}
