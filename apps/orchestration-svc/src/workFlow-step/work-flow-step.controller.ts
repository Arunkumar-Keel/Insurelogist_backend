import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowStepService } from './work-flow-step.service';

@Controller()
export class WorkflowStepGrpcController {
  constructor(private readonly workflowStepService: WorkflowStepService) { }

  @GrpcMethod('OrchestrationService', 'CreateWorkflowStep')
  async createWorkflowStep(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      config: data.config ? JSON.parse(data.config) : {},
    };
    const workflowstep = await this.workflowStepService.createWorkflowStep(parsedData);
    const response = {
      ...workflowstep,
      config: JSON.stringify(workflowstep?.config),

    };

    return response;

  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowStep')
  async getWorkflowStep(data: { id: string; meta?: any }) {
        const { id, meta } = data;
    const workflowStep = await this.workflowStepService.getWorkflowStep(id,meta);
    return {
      ...workflowStep,
      config: JSON.stringify(workflowStep?.config),

    };
  }

  @GrpcMethod('OrchestrationService', 'UpdateWorkflowStep')
  async updateWorkflowStep(data: { id: string; meta?: any } & any) {
    const { id, meta, ...dto } = data;
    const workflowStep = await this.workflowStepService.updateWorkflowStep(id, dto,meta);
     const response = {
      ...workflowStep,
      config: JSON.stringify(workflowStep?.config),

    };

    return response;

  }

 @GrpcMethod('OrchestrationService', 'ListWorkflowSteps')
async listWorkflowSteps(payload: any): Promise<{
 items: any[];
  total: number;
  page: number;
  limit: number;
  totalPages?: number;
}> {
  const {
    page = 1,
    limit = 10,
    workflowDictionaryId,
    stepTypeId,
    stepCode,
    stepOrder,
    isParallel,
    isOptional,
    schemaId,
    isActive,

    sortBy = 'stepOrder',
    sortOrder = 'asc',
    searchTerm,
    dropdown = false,
  } = payload;

  const filters: Record<string, any> = {};

  if (workflowDictionaryId) filters.workflowDictionaryId = workflowDictionaryId;
  if (stepTypeId) filters.stepTypeId = stepTypeId;
  if (stepCode) filters.stepCode = stepCode;
  if (stepOrder !== undefined) filters.stepOrder = stepOrder;
  if (isParallel !== undefined) filters.isParallel = isParallel;
  if (isOptional !== undefined) filters.isOptional = isOptional;
  if (schemaId) filters.schemaId = schemaId;
  if (isActive !== undefined) filters.isActive = isActive;
  const result = await this.workflowStepService.listWorkflowSteps({
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });
   const items = result.items.map((workflowstep) => ({
      ...workflowstep,
      config: JSON.stringify(workflowstep?.config),

    }));
 return {
  items:items,
  total: result.total,
  page: result.page,
  limit: result.limit,
  totalPages: result.totalPages,
};

}


  @GrpcMethod('OrchestrationService', 'DeleteWorkflowSteps')
  async deleteWorkflowSteps(data: { ids: string[], meta?: any }) {
    return await this.workflowStepService.deleteWorkflowSteps(
      data.ids,
      data.meta,
    );
  }
}