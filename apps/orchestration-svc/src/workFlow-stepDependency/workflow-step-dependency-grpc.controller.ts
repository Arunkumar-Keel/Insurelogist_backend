// workflow-step-dependency-grpc.controller.ts
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';

@Controller()
export class WorkflowStepDependencyGrpcController {
  constructor(private readonly workflowStepDependencyService: WorkflowStepDependencyService) {}

  @GrpcMethod('OrchestrationService', 'CreateWorkflowStepDependency')
  async createWorkflowStepDependency(data: any) {  
      const workflowStepDependency = await this.workflowStepDependencyService.createWorkflowStepDependency(data);      
      return workflowStepDependency;
    } 

  @GrpcMethod('OrchestrationService', 'GetWorkflowStepDependency')
  async getWorkflowStepDependency(data: { id: string }) {
    const workflowStepDependency = await this.workflowStepDependencyService.getWorkflowStepDependency(data.id);
    return  workflowStepDependency ;
  }

  @GrpcMethod('OrchestrationService', 'UpdateWorkflowStepDependency')
  async updateWorkflowStepDependency(data: any) {
    const { id, ...dto } = data;
    const workflowStepDependency = await this.workflowStepDependencyService.updateWorkflowStepDependency(id, dto);
    return  workflowStepDependency;
  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowStepDependencies')
async listWorkflowStepDependencies(payload: any): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
}> {
  const {
    page,
    limit,
    stepId,
    dependsOnStepId,
    dependencyTypeId,
    isActive,
    sortBy = 'createdAt',
    sortOrder = 'asc',
    searchTerm,
    dropdown = false,
  } = payload;

  const filters = {
    stepId,
    dependsOnStepId,
    dependencyTypeId,
    isActive,
  };

  const result = await this.workflowStepDependencyService.listWorkflowStepDependencies({
    page,
    limit,
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  });

  return {
    items: result.items,
    total: result.total,
    currentPage: result.page,
    totalPages: result.totalPages,
  };
}


  @GrpcMethod('OrchestrationService', 'DeleteWorkflowStepDependencies')
  async deleteWorkflowStepDependencies(data: { ids: string[]; deleted_by?: string }) {
    return await this.workflowStepDependencyService.deleteWorkflowStepDependencies(
      data.ids,
      data.deleted_by,
    );
  }
}