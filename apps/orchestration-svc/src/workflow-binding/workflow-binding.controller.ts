import { Controller } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListWorkflowBindingDto, UpdateWorkflowBindingDto } from './dto/workflow-binding.dto';

@Controller('workflow-binding')
export class WorkflowBindingController {
  constructor(private readonly workflowBindingService: WorkflowBindingService) { }
  @GrpcMethod('OrchestrationService', 'CreateWorkflowBinding')
  async createWorkflowBinding(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      bindingConfig: data.bindingConfig ? JSON.parse(data.bindingConfig) : {},


    };
    const workflowbinding = await this.workflowBindingService.createWorkflowBinding(parsedData);
    const response = {
      ...workflowbinding,
      bindingConfig: JSON.stringify(workflowbinding.bindingConfig),

    };

    return response;

  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowBinding')
  async getWorkflowBinding(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const workflowbinding = await this.workflowBindingService.getWorkflowBinding(id, meta);
    return {
      ...workflowbinding,
      bindingConfig: JSON.stringify(workflowbinding?.bindingConfig),

    };
  };


  @GrpcMethod('OrchestrationService', 'UpdateWorkflowBinding')
  async updateWorkflowBinding(data: { id: string; meta?: any } & UpdateWorkflowBindingDto) {
    const { id, meta, ...dto } = data;
    const parsedDto = {
      ...dto,
      bindingConfig: typeof dto.bindingConfig === 'string' ? JSON.parse(dto.bindingConfig) : dto.bindingConfig || {},

    };

    const workflowbinding = await this.workflowBindingService.updateWorkflowBinding(id, parsedDto, meta);
    if (!workflowbinding) {
      return null;
    }
    return {
      ...workflowbinding,
      bindingConfig: typeof workflowbinding?.bindingConfig === 'object' ? JSON.stringify(workflowbinding.bindingConfig) : workflowbinding.bindingConfig,

    };
  }

  @GrpcMethod('OrchestrationService', 'DeleteWorkflowBinding')
  async deleteWorkflowBinding(data: { ids: string[], meta?: any }) {
    await this.workflowBindingService.deleteWorkflowBinding(data.ids, data.meta); return {};
  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowBinding')
  async listWorkflowBinding(payload: ListWorkflowBindingDto): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page,
      limit,
      isActive,
      workflowStepId,
      bindingTypeId,
      environmentId,
      bindingId,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;

    const filters = { isActive, createdBy, updatedBy, workflowStepId, bindingId, environmentId, bindingTypeId };

    const result = await this.workflowBindingService.listWorkflowBinding({
      page,
      limit,
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });


    const items = result.items.map((workflowbinding) => ({
      ...workflowbinding,
      bindingConfig: JSON.stringify(workflowbinding?.bindingConfig),

    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }


  @GrpcMethod('OrchestrationService', 'GetWorkflowBindingData')
async getWorkflowBindingData(payload: { 
  bindingTypeId: string,
  page?: number,
  limit?: number,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc',
  searchTerm?: string,
  dropdown?: boolean
}) {
  const { bindingTypeId, page = 1, limit = 10, sortBy, sortOrder, searchTerm, dropdown = false } = payload;

  const workflowBinding = await this.workflowBindingService.getWorkflowBindingData(bindingTypeId, {
    page,
    limit,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });

  return {
    bindingTypeId: workflowBinding.bindingTypeId,
    code: workflowBinding.code,
    items: workflowBinding.items,
    total: workflowBinding.total,
    page: workflowBinding.page,
    limit: workflowBinding.limit,
    totalPages: workflowBinding.totalPages,
  };
}

}
