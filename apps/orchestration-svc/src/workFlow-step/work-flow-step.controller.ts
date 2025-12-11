import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowStepService } from './work-flow-step.service';

@Controller()
export class WorkflowStepGrpcController {
  constructor(private readonly workflowStepService: WorkflowStepService) { }

  @GrpcMethod('OrchestrationService', 'CreateWorkflowStep')
  async createWorkflowStep(data: any) {
    const parsedData = {
      ...data,
      config: data.config ? JSON.parse(data.config) : {},
    };
    const workflowstep = await this.workflowStepService.createWorkflowStep(parsedData);
    const response = {
      ...workflowstep,
      config: JSON.stringify(workflowstep.config),

    };

    return response;

  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowStep')
  async getWorkflowStep(data: { id: string }) {
    const workflowStep = await this.workflowStepService.getWorkflowStep(data.id);
    return workflowStep ;
  }

  @GrpcMethod('OrchestrationService', 'UpdateWorkflowStep')
  async updateWorkflowStep(data: any) {
    const { id, ...dto } = data;
    const workflowStep = await this.workflowStepService.updateWorkflowStep(id, dto);
    return workflowStep;

  }

  @GrpcMethod('OrchestrationService', 'ListWorkflowSteps')
  async listWorkflowSteps(data: any) {
    const WorkflowStep= await this.workflowStepService.listWorkflowSteps(data);
    console.log(WorkflowStep,"WorkflowStepWorkflowStepWorkflowStep")
    return WorkflowStep
  }

  @GrpcMethod('OrchestrationService', 'DeleteWorkflowSteps')
  async deleteWorkflowSteps(data: { ids: string[]; deleted_by?: string }) {
    return await this.workflowStepService.deleteWorkflowSteps(
      data.ids,
      data.deleted_by,
    );
  }
}