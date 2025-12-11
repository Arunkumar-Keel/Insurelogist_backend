import { Controller} from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { GrpcMethod } from '@nestjs/microservices';
import { ListWorkflowStepFieldMappingDto, UpdateWorkflowStepFieldMappingDto } from './dto/workflow-step-field-mapping.dto';

@Controller('workflow-step-field-mapping')
export class WorkflowStepFieldMappingController {
  constructor(private readonly workflowStepFieldMappingService: WorkflowStepFieldMappingService) {}
 @GrpcMethod('OrchestrationService', 'CreateWorkflowStepFieldMapping')
  async createWorkflowStepFieldMapping(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      mappingConfig: data.mappingConfig ? JSON.parse(data.mappingConfig) : {},


    };
    const workflowbinding = await this.workflowStepFieldMappingService.createWorkflowStepFieldMapping(parsedData);
    const response = {
      ...workflowbinding,
      mappingConfig: JSON.stringify(workflowbinding.mappingConfig),

    };

    return response;

  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowStepFieldMapping')
  async getWorkflowStepFieldMapping(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const workflowbinding = await this.workflowStepFieldMappingService.getWorkflowStepFieldMapping(id, meta);
    return {
      ...workflowbinding,
      mappingConfig: JSON.stringify(workflowbinding.mappingConfig),

    };
  };


  @GrpcMethod('OrchestrationService', 'UpdateWorkflowStepFieldMapping')
  async updateWorkflowStepFieldMapping(data: { id: string; meta?: any } & UpdateWorkflowStepFieldMappingDto) {
    const { id, meta, ...dto } = data;
    const parsedDto = {
      ...dto,
      mappingConfig: typeof dto.mappingConfig === 'string' ? JSON.parse(dto.mappingConfig) : dto.mappingConfig || {},

    };

    const workflowbinding = await this.workflowStepFieldMappingService.updateWorkflowStepFieldMapping(id, parsedDto, meta);

    return {
      ...workflowbinding,
      mappingConfig: typeof workflowbinding.mappingConfig === 'object' ? JSON.stringify(workflowbinding.mappingConfig) : workflowbinding.mappingConfig,

    };
  }

  @GrpcMethod('OrchestrationService', 'DeleteWorkflowStepFieldMapping')
  async deleteWorkflowStepFieldMapping(data: { ids: string[], meta?: any }) {
    await this.workflowStepFieldMappingService.deleteWorkflowStepFieldMapping(data.ids, data.meta); return {};
  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowStepFieldMapping')
  async listWorkflowStepFieldMapping(payload: ListWorkflowStepFieldMappingDto): Promise<{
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
      dataDirectionId,
      fieldId,
      createdBy,
      updatedBy,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,

    } = payload;

    const filters = { isActive, createdBy, updatedBy, workflowStepId, fieldId ,dataDirectionId};

    const result = await this.workflowStepFieldMappingService.listWorkflowStepFieldMapping({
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
      mappingConfig: JSON.stringify(workflowbinding.mappingConfig),

    }));
    return {
      items: items,
      total: result.total,
      currentPage: result.page,
      totalPages: result.totalPages,
    };
  }

 
}
