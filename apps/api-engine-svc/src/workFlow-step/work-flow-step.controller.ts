import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowStepService } from './work-flow-step.service';

@Controller()
export class WorkflowStepGrpcController {
  constructor(private readonly workflowStepService: WorkflowStepService) {}

  @GrpcMethod('ApiEngineService', 'CreateWorkflowStep')
  async createWorkflowStep(data: any) {
    const workflowStep = await this.workflowStepService.createWorkflowStep(data);
    return { workflow_step: workflowStep };
  }

  @GrpcMethod('ApiEngineService', 'GetWorkflowStep')
  async getWorkflowStep({ id }: { id: string }) {
    const workflowStep = await this.workflowStepService.getWorkflowStep(id);
    return { workflow_step: workflowStep };
  }

  @GrpcMethod('ApiEngineService', 'UpdateWorkflowStep')
  async updateWorkflowStep(data: any) {
    const { id, ...dto } = data;
    const workflowStep = await this.workflowStepService.updateWorkflowStep(id, dto);
    return { workflow_step: workflowStep };
  }

  @GrpcMethod('ApiEngineService', 'ListWorkflowSteps')
  async listWorkflowSteps(payload: any) {
    const result = await this.workflowStepService.listWorkflowSteps(payload);
    return result;
  }

  @GrpcMethod('ApiEngineService', 'DeleteWorkflowSteps')
  async deleteWorkflowSteps(data: { ids: string[]; deleted_by?: string }) {
    const result = await this.workflowStepService.deleteWorkflowSteps(
      data.ids,
      data.deleted_by,
    );
    return result;
  }
}