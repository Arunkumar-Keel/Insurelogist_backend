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
        insurerRegistryId: data.insurerRegistryId,
        entityTypeId: data.entityTypeId,
        entityId: data.entityId
      });

      const request = {
        workflowCode: data.workflowCode,
        insurerRegistryId: data.insurerRegistryId,
        entityTypeId: data.entityTypeId,
        entityId: data.entityId,
        inputData: data.inputData ? JSON.parse(data.inputData) : {},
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

  // /**
  //  * Get workflow status via gRPC
  //  */
  // @GrpcMethod('OrchestrationService', 'GetWorkflowStatus')
  // async getWorkflowStatus(data: { workflowInstanceId: string }) {
  //   try {
  //     this.logger.log('gRPC: Getting workflow status', {
  //       workflowInstanceId: data.workflowInstanceId
  //     });

  //     const result = await this.workflowOrchestratorService.getWorkflowStatus(
  //       data.workflowInstanceId
  //     );

  //     return {
  //       status: {
  //         ...result.data,
  //         contextData: result.data?.contextData ? JSON.stringify(result.data.contextData) : null,
  //         steps: result.data?.steps?.map(step => ({
  //           ...step,
  //           inputData: step.inputData ? JSON.stringify(step.inputData) : null,
  //           outputData: step.outputData ? JSON.stringify(step.outputData) : null
  //         }))
  //       },
  //       success: result.success
  //     };
  //   } catch (error) {
  //     this.logger.error('gRPC: Failed to get workflow status', {
  //       workflowInstanceId: data.workflowInstanceId,
  //       error: error.message
  //     });

  //     return {
  //       status: null,
  //       success: false,
  //       error: {
  //         code: error.error?.code || 'STATUS_RETRIEVAL_ERROR',
  //         message: error.message || error.error?.message
  //       }
  //     };
  //   }
  // }

  // /**
  //  * List workflows for insurer via gRPC
  //  */
  // @GrpcMethod('OrchestrationService', 'ListWorkflows')
  // async listWorkflows(data: { insurerRegistryId?: string; gProductId?: string }) {
  //   try {
  //     this.logger.log('gRPC: Listing workflows', {
  //       insurerRegistryId: data.insurerRegistryId,
  //       gProductId: data.gProductId
  //     });

  //     const result = await this.workflowOrchestratorService.listWorkflows(
  //       data.insurerRegistryId,
  //       data.gProductId
  //     );

  //     return {
  //       workflows: result.data || [],
  //       success: result.success
  //     };
  //   } catch (error) {
  //     this.logger.error('gRPC: Failed to list workflows', {
  //       insurerRegistryId: data.insurerRegistryId,
  //       error: error.message
  //     });

  //     return {
  //       workflows: [],
  //       success: false,
  //       error: {
  //         code: error.error?.code || 'LIST_WORKFLOWS_ERROR',
  //         message: error.message || error.error?.message
  //       }
  //     };
  //   }
  // }

  // /**
  //  * Cancel workflow execution via gRPC
  //  */
  // @GrpcMethod('OrchestrationService', 'CancelWorkflow')
  // async cancelWorkflow(data: { workflowInstanceId: string; reason?: string }) {
  //   try {
  //     this.logger.log('gRPC: Cancelling workflow', {
  //       workflowInstanceId: data.workflowInstanceId,
  //       reason: data.reason
  //     });

  //     const result = await this.workflowOrchestratorService.cancelWorkflow(
  //       data.workflowInstanceId,
  //       data.reason
  //     );

  //     return {
  //       success: result.success,
  //       result: result.data
  //     };
  //   } catch (error) {
  //     this.logger.error('gRPC: Failed to cancel workflow', {
  //       workflowInstanceId: data.workflowInstanceId,
  //       error: error.message
  //     });

  //     return {
  //       success: false,
  //       error: {
  //         code: error.error?.code || 'CANCEL_WORKFLOW_ERROR',
  //         message: error.message || error.error?.message
  //       }
  //     };
  //   }
  // }

  /**
   * Retry failed workflow step via gRPC
   */
  @GrpcMethod('OrchestrationService', 'RetryWorkflowStep')
  async retryWorkflowStep(data: { 
    workflowInstanceId: string; 
    stepCode: string;
    inputData?: string;
  }) {
    try {
      this.logger.log('gRPC: Retrying workflow step', {
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode
      });

      const parsedInputData = data.inputData ? JSON.parse(data.inputData) : undefined;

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