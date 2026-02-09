import { Controller, Logger } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { WorkflowOrchestratorService } from './orchestrator.service';

@Controller()
export class WorkflowOrchestratorGrpcController {
  private readonly logger = new Logger(WorkflowOrchestratorGrpcController.name);

  constructor(
    private readonly workflowOrchestratorService: WorkflowOrchestratorService
  ) {}

  /**
   * Execute workflow orchestration via gRPC
   */
  @GrpcMethod('OrchestrationService', 'WorkFlowOrchestrator')
  async workFlowOrchestrator(data: any) {
    try {
      this.logger.log('gRPC: Received workflow execution request', {
        workflowCode: data.workflowCode,
        insurerId: data.insurerId,
        entityTypeId: data.entityTypeId,
        entityId: data.entityId
      });

      const request = {
        workflowCode: data.workflowCode,
        insurerId: data.insurerId,
        entityTypeId: data.entityTypeId,
        entityId: data.entityId,
        workFlowInPut: data.workFlowInPut ? JSON.parse(data.workFlowInPut) : {},
        metadata: data.metadata ? JSON.parse(data.metadata) : undefined
      };

      const result = await this.workflowOrchestratorService.createExecuteWorkFlow(request);

      this.logger.log('gRPC: Workflow execution completed', {
        workflowInstanceId: result.data?.workflowInstanceId,
        success: result.success
      });

      return {
        workflow: {
          workflowInstanceId: result.data?.workflowInstanceId,
          success: result.data?.success,
          outputData: result.data?.outputData ? JSON.stringify(result.data.outputData) : null,
          error: result.data?.error
        },
        success: result.success,
        message: result.message
      };
    } catch (error) {
      this.logger.error('gRPC: Workflow execution failed', {
        workflowCode: data.workflowCode,
        error: error.message,
        stack: error.stack
      });

      return {
        workflow: null,
        success: false,
        error: {
          code: error.error?.code || 'WORKFLOW_EXECUTION_ERROR',
          message: error.message || error.error?.message
        }
      };
    }
  }

  /**
   * Retry failed workflow step via gRPC
   */
  @GrpcMethod('OrchestrationService', 'RetryWorkflowStep')
  async retryWorkflowStep(data: { 
    workflowInstanceId: string; 
    stepCode: string;
    workFlowInPut?: string;
  }) {
    try {
      this.logger.log('gRPC: Retrying workflow step', {
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode
      });

      const parsedInputData = data.workFlowInPut ? JSON.parse(data.workFlowInPut) : undefined;

      const result = await this.workflowOrchestratorService.retryWorkflowStep(
        data.workflowInstanceId,
        data.stepCode,
        parsedInputData
      );

      return {
        success: result.success,
        result: {
          ...result.data,
          outputData: result.data?.outputData ? JSON.stringify(result.data.outputData) : null
        }
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to retry workflow step', {
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode,
        error: error.message
      });

      return {
        success: false,
        error: {
          code: error.error?.code || 'RETRY_STEP_ERROR',
          message: error.message || error.error?.message
        }
      };
    }
  }
}