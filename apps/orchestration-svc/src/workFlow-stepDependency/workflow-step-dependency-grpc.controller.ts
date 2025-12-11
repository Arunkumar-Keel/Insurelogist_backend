// workflow-step-dependency-grpc.controller.ts
import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowStepDependencyService } from './workflow-step-dependency.service';

@Controller()
export class WorkflowStepDependencyGrpcController {
  constructor(private readonly workflowStepDependencyService: WorkflowStepDependencyService) {}

  @GrpcMethod('OrchestrationService', 'CreateWorkflowStepDependency')
  async createWorkflowStepDependency(data: any) {    
    try {
      const workflowStepDependency = await this.workflowStepDependencyService.createWorkflowStepDependency(data);      
      const response = { workflow_step_dependency: workflowStepDependency };      
      return response;
    } catch (error) {
      console.error('gRPC Controller error:', error);
      throw error;
    }
  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowStepDependency')
  async getWorkflowStepDependency(data: { id: string }) {
    const workflowStepDependency = await this.workflowStepDependencyService.getWorkflowStepDependency(data.id);
    return { workflow_step_dependency: workflowStepDependency };
  }

  @GrpcMethod('OrchestrationService', 'UpdateWorkflowStepDependency')
  async updateWorkflowStepDependency(data: any) {
    const { id, ...dto } = data;
    const workflowStepDependency = await this.workflowStepDependencyService.updateWorkflowStepDependency(id, dto);
    return { workflow_step_dependency: workflowStepDependency };
  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowStepDependencies')
  async listWorkflowStepDependencies(data: any) {
    return await this.workflowStepDependencyService.listWorkflowStepDependencies(data);
  }

  @GrpcMethod('OrchestrationService', 'DeleteWorkflowStepDependencies')
  async deleteWorkflowStepDependencies(data: { ids: string[]; deleted_by?: string }) {
    return await this.workflowStepDependencyService.deleteWorkflowStepDependencies(
      data.ids,
      data.deleted_by,
    );
  }
}