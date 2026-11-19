import { Controller, InternalServerErrorException, NotFoundException, UseInterceptors } from '@nestjs/common';
import { StatusService } from './status.service';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { WorkflowCancel, WorkflowPause, WorkflowResume } from './dto/workflow-pause.dto';
import { OrchestrationAuditInterceptor } from '../interceptor/orchestration-audit.interceptor';
@Controller('status')
export class StatusController {
  constructor(private readonly statusService: StatusService) { }

  @UseInterceptors(OrchestrationAuditInterceptor)
  @GrpcMethod('OrchestrationService', 'GetStatus')
  async getStatus(data: { id: string; meta?: any }) {
    const store = await this.statusService.getStatus(data.id, data.meta);
    return {
      ...store,
      currentStep: store?.currentStep
        ? {
          ...store.currentStep,
          outputData:
            typeof store.currentStep.outputData === "string"
              ? store.currentStep.outputData
              : JSON.stringify(store.currentStep.outputData),

        }
        : null,
    }

  }

  @GrpcMethod('OrchestrationService', 'GetCurrentStep')
  async getCurrentStep(data: { id: string; meta?: any }) {
    const result = await this.statusService.getCurrentStep(data.id, data.meta);
    return {
      ...result,
      Step: result?.Step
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
  async workflowPause(data: WorkflowPause & { meta?: any }) {
    console.log(data,"dataaaaa")
    return this.statusService.workflowPause(data);
  }

  @GrpcMethod('OrchestrationService', 'WorkflowResume')
  async workflowResume(data: any & { meta?: any }) {
    const workFlowInPut = data.workFlowInPut || data.workFlowInPutJson;
    const parsedData = {
      ...data,
      workFlowInPut: typeof workFlowInPut === 'string' ? JSON.parse(workFlowInPut) : workFlowInPut,
    };
    return this.statusService.workflowResume(parsedData);
  }

  @GrpcMethod('OrchestrationService', 'WorkflowCancel')
  async workflowCancel(data: WorkflowCancel & { meta?: any }) {
    return this.statusService.workflowCancel(data);
  }

  @GrpcMethod('OrchestrationService', 'WorkflowComplete')
  async workflowComplete(data: any & { meta?: any }) {
    const parsedData = {
      ...data,
      workflowInput: data.workflowInput ? JSON.parse(data.workflowInput) : {},


    };
    return this.statusService.workflowComplete(parsedData);
  }

  @GrpcMethod('OrchestrationService', 'GetWorkflowResult')
  async getWorkflowResult(data: {
    workflowInstanceId: string;
    includeStepDetails?: boolean;
    includeContextData?: boolean;
    meta?: string;
  }) {
    const parsedMeta = data.meta ? JSON.parse(data.meta) : undefined;

    const result = await this.statusService.getWorkflowResult({
      id: data.workflowInstanceId,
      includeStepDetails: data.includeStepDetails,
      includeContextData: data.includeContextData,
      meta: parsedMeta,
    });
        console.log( result," resultsss")

    console.log( result.entityId,"result.entityId")
    // Serialize complex objects to JSON strings for gRPC
    return {
      workflowInstanceId: result.workflowInstanceId,
      workflowStatus: result.workflowStatus,
      resultData: result.resultData ? JSON.stringify(result.resultData) : null,
      stepResults: result.stepResults ? JSON.stringify(result.stepResults) : null,
      resultDataJson: JSON.stringify(result.resultData),
      error: result.error ? JSON.stringify(result.error) : null,
      metadata: JSON.stringify(result.metadata),
      completedStepOutputsJson: result.completedStepOutputs
        ? JSON.stringify(result.completedStepOutputs)
        : '[]',
      entityId: result.entityId ?? null,
    };
  }


  @GrpcMethod('OrchestrationService', 'GetWorkflowStepResult')
  async getWorkflowStepResult(data: {
    workflowInstanceId: string;
    stepCode: string;
    meta?: string;
  }) {
    try {
      const parsedMeta = data.meta ? JSON.parse(data.meta) : undefined;

      const result = await this.statusService.getWorkflowStepResult({
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode,
        meta: parsedMeta,
      });


      return {
        workflowInstanceId: result.workflowInstanceId,
        workflowStatus: result.workflowStatus,
        step: JSON.stringify(result.step),
        execution: JSON.stringify(result.execution),
        data: JSON.stringify(result.data),
        error: result.error ? JSON.stringify(result.error) : null,
        metadata: JSON.stringify(result.metadata),
      };
    } catch (error) {
      console.log('Error in gRPC controller:', error);

      // Map NestJS exceptions to gRPC RpcExceptions
      if (error instanceof NotFoundException) {
        throw new RpcException({
          code: 5, // NOT_FOUND
          message: error.message,
        });
      }

      if (error instanceof InternalServerErrorException) {
        throw new RpcException({
          code: 13, // INTERNAL
          message: error.message,
        });
      }

      // Default error handling
      throw new RpcException({
        code: 2, // UNKNOWN
        message: error.message || 'An unexpected error occurred',
      });
    }
  }

  // @GrpcMethod('OrchestrationService', 'GetHealthQuoteComparison')
  // async getHealthQuoteComparison(data: {
  //   workflowInstanceId?: string;
  //   instanceKey?: string;
  //   entityId?: string;
  //   gSubProductIds?: string[];
  //   stepCodes?: string[];
  // }) {
  //   const result = await this.statusService.getHealthQuoteComparison({
  //     workflowInstanceId: data.workflowInstanceId,
  //     gSubProductIds: data.gSubProductIds,
  //   });
  //   return {
  //     workflowInstanceId: result.workflowInstanceId,
  //     plans: result.plans || [],
  //     categories: result.categories || [],
  //     compareDetailJson: JSON.stringify(result.compareDetail),
  //   };
  // }
}
