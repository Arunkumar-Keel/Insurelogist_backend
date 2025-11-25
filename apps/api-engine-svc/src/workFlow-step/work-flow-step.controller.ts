import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowStepService } from './work-flow-step.service';

@Controller()
export class WorkflowStepGrpcController {
  constructor(private readonly workflowStepService: WorkflowStepService) {}

  @GrpcMethod('ApiEngineService', 'CreateWorkflowStep')
  async createWorkflowStep(data: any) {    
    try {
      const workflowStep = await this.workflowStepService.createWorkflowStep(data);      
      const response = { workflow_step: workflowStep };      
      return response;
    } catch (error) {
      console.error('gRPC Controller error:', error);
      throw error;
    }
  }

  @GrpcMethod('ApiEngineService', 'GetWorkflowStep')
  async getWorkflowStep(data: { id: string }) {
    const workflowStep = await this.workflowStepService.getWorkflowStep(data.id);
    return { workflow_step: workflowStep };
  }

  @GrpcMethod('ApiEngineService', 'UpdateWorkflowStep')
  async updateWorkflowStep(data: any) {
    const { id, ...dto } = data;
    const workflowStep = await this.workflowStepService.updateWorkflowStep(id, dto);
    return { workflow_step: workflowStep };
  }

  @GrpcMethod('ApiEngineService', 'ListWorkflowSteps')
  async listWorkflowSteps(data: any) {
    return await this.workflowStepService.listWorkflowSteps(data);
  }

  @GrpcMethod('ApiEngineService', 'DeleteWorkflowSteps')
  async deleteWorkflowSteps(data: { ids: string[]; deleted_by?: string }) {
    return await this.workflowStepService.deleteWorkflowSteps(
      data.ids,
      data.deleted_by,
    );
  }
}