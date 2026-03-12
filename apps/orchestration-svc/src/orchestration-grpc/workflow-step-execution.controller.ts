import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import {
  StepExecutionRequest,
  StepExecutionResponse,
  StepStatusRequest,
  StepStatusResponse,
  WorkflowStatusRequest,
  WorkflowStatusResponse,
  GetStatusRequest,
  GetStatusResponse,
  GetCurrentStepRequest,
  GetCurrentStepResponse,
  WorkflowPause,
  WorkflowPauseResponse,
  WorkflowResume,
  WorkflowResumeResponse,
  WorkflowCancel,
  WorkflowCancelResponse,
  WorkflowComplete,
  WorkflowCompleteResponse,
  GetWorkflowResultRequest,
  GetWorkflowResultResponseGrpc,
  GetWorkflowStepResultRequest,
  GetWorkflowStepResultResponseGrpc,
} from './interfaces';
import { WorkflowStepExecutionService } from './workflow-step-execution.service';

@Controller()
export class WorkflowStepExecutionController {
  private readonly logger: Logger = new Logger(WorkflowStepExecutionController.name);

  constructor(
    private readonly workflowStepExecutionService: WorkflowStepExecutionService,
  ) {}

  /**
   * Execute workflow step
   */
  @GrpcMethod('OrchestrationService', 'ExecuteWorkflowStep')
  async executeWorkflowStep(
    request: StepExecutionRequest,
  ): Promise<StepExecutionResponse> {
    this.logger.debug('gRPC method invoked: ExecuteWorkflowStep', {
      stepCode: request.stepCode,
      stepInstanceId: request.stepInstanceId,
    });

    return this.workflowStepExecutionService.executeStep(request);
  }

  /**
   * Get step status
   */
  @GrpcMethod('OrchestrationService', 'GetStepStatus')
  async getStepStatus(request: StepStatusRequest): Promise<StepStatusResponse> {
    this.logger.debug('gRPC method invoked: GetStepStatus', {
      stepInstanceId: request.stepInstanceId,
    });

    return this.workflowStepExecutionService.getStepStatus(request);
  }

  /**
   * Get workflow status
   */
  @GrpcMethod('OrchestrationService', 'GetWorkflowStatus')
  async getWorkflowStatus(
    request: WorkflowStatusRequest,
  ): Promise<WorkflowStatusResponse> {
    this.logger.debug('gRPC method invoked: GetWorkflowStatus', {
      workflowInstanceId: request.workflowInstanceId,
    });

    return this.workflowStepExecutionService.getWorkflowStatus(request);
  }

  /**
   * Get detailed status
   */
  // @GrpcMethod('OrchestrationService', 'GetStatus')
  // async getStatus(request: GetStatusRequest): Promise<GetStatusResponse> {
  //   this.logger.debug('gRPC method invoked: GetStatus', {
  //     workflowInstanceId: request.id,
  //   });
  //   let result=await this.workflowStepExecutionService.getDetailedStatus(request);
  //   console.log(result,"result")
  //   return result
  // }

  /**
   * Get current step
   */
  @GrpcMethod('OrchestrationService', 'GetCurrentStep')
  async getCurrentStep(request: GetCurrentStepRequest): Promise<GetCurrentStepResponse> {
    this.logger.debug('gRPC method invoked: GetCurrentStep', {
      workflowInstanceId: request.id,
    });

    return this.workflowStepExecutionService.getCurrentStep(request);
  }

  /**
   * Pause workflow
   */
  // @GrpcMethod('OrchestrationService', 'WorkflowPause')
  // async workflowPause(request: WorkflowPause): Promise<WorkflowPauseResponse> {
  //   this.logger.debug('gRPC method invoked: WorkflowPause', {
  //     workflowInstanceId: request.id,
  //   });

  //   return this.workflowStepExecutionService.pauseWorkflow(request);
  // }

  /**
   * Resume workflow
   */
  @GrpcMethod('OrchestrationService', 'WorkflowResume')
  async workflowResume(request: WorkflowResume): Promise<WorkflowResumeResponse> {
    this.logger.debug('gRPC method invoked: WorkflowResume', {
      workflowInstanceId: request.id,
    });

    return this.workflowStepExecutionService.resumeWorkflow(request);
  }

  /**
   * Cancel workflow
   */
  @GrpcMethod('OrchestrationService', 'WorkflowCancel')
  async workflowCancel(request: WorkflowCancel): Promise<WorkflowCancelResponse> {
    this.logger.debug('gRPC method invoked: WorkflowCancel', {
      workflowInstanceId: request.id,
    });

    return this.workflowStepExecutionService.cancelWorkflow(request);
  }

  /**
   * Complete workflow
   */
  @GrpcMethod('OrchestrationService', 'WorkflowComplete')
  async workflowComplete(
    request: WorkflowComplete,
  ): Promise<WorkflowCompleteResponse> {
    this.logger.debug('gRPC method invoked: WorkflowComplete', {
      workflowInstanceId: request.id,
    });

    return this.workflowStepExecutionService.completeWorkflow(request);
  }

  /**
   * Get workflow result
   */
  // @GrpcMethod('OrchestrationService', 'GetWorkflowResult')
  // async getWorkflowResult(
  //   request: GetWorkflowResultRequest,
  // ): Promise<GetWorkflowResultResponseGrpc> {
  //   this.logger.debug('gRPC method invoked: GetWorkflowResult', {
  //     workflowInstanceId: request.workflowInstanceId,
  //   });
  //   return this.workflowStepExecutionService.getWorkflowResult(request);
  // }

  /**
   * Get workflow step result
   */
  @GrpcMethod('OrchestrationService', 'GetWorkflowStepResult')
  async getWorkflowStepResult(
    request: GetWorkflowStepResultRequest,
  ): Promise<GetWorkflowStepResultResponseGrpc> {
    this.logger.debug('gRPC method invoked: GetWorkflowStepResult', {
      workflowInstanceId: request.workflowInstanceId,
      stepCode: request.stepCode,
    });

    return this.workflowStepExecutionService.getWorkflowStepResult(request);
  }
}