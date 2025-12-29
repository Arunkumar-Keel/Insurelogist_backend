import { Controller } from '@nestjs/common';
import { StatusService } from './status.service';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowCancel, WorkflowComplete, WorkflowPause, WorkflowResume } from './dto/workflow-pause.dto';
@Controller('status')
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

 @GrpcMethod('OrchestrationService', 'GetStatus')
  async getStatus(data: { id: string;meta?: any }) {
   const store = await this.statusService.getStatus(data.id,data.meta);
    return store
   
 }

  @GrpcMethod('OrchestrationService', 'GetCurrentStep')
  async getCurrentStep(data: { id: string;meta?: any }) {
   const result = await this.statusService.getCurrentStep(data.id,data.meta);
   return {
    ...result,
    Step: result.Step
      ? {
          ...result.Step,
          inputData: result.Step.inputData
            ? JSON.stringify(result.Step.inputData)
            : null,
          config: result.Step.config
            ? JSON.stringify(result.Step.config)
            : null,
        }
      : null,
  };
}

@GrpcMethod('OrchestrationService', 'WorkflowPause')
  async workflowPause(data:WorkflowPause  & { meta?: any }) {
    return this.statusService.workflowPause(data);
  }

  @GrpcMethod('OrchestrationService', 'WorkflowResume')
  async workflowResume(data:WorkflowResume  & { meta?: any }) {
    return this.statusService.workflowResume(data);
  }

  @GrpcMethod('OrchestrationService', 'WorkflowCancel')
  async workflowCancel(data:WorkflowCancel  & { meta?: any }) {
    return this.statusService.workflowCancel(data);
  }

   @GrpcMethod('OrchestrationService', 'WorkflowComplete')
  async workflowComplete(data:any  & { meta?: any }) {
     const parsedData = {
      ...data,
      workflowInput: data.workflowInput ? JSON.parse(data.workflowInput) : {},


    };
    return this.statusService.workflowComplete(parsedData);
  }
}
