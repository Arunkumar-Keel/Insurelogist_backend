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
  @GrpcMethod('OrchestrationService', 'ExecuteWorkflow')
  async executeWorkflow(data: any) {
    try {
      this.logger.log('gRPC: Received workflow execution request', {
        workflowCode: data.workflowCode,
        insurerRegistryId: data.insurerRegistryId
      });

      const result: any = await this.workflowOrchestratorService.createExecuteWorkFlow(data);

      this.logger.log('gRPC: Workflow execution completed', {
        workflowInstanceId: result.workflowInstanceId,
        success: result.success
      });

      return {
        workflow: result
      };
    } catch (error) {
      this.logger.error('gRPC: Workflow execution failed', {
        workflowCode: data.workflowCode,
        error: error.message,
        stack: error.stack
      });

      return {
        workflow: null,
        error: {
          code: 'WORKFLOW_EXECUTION_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * Get workflow status via gRPC
   */
  @GrpcMethod('OrchestrationService', 'GetWorkflowStatus')
  async getWorkflowStatus(data: { workflowInstanceId: string }) {
    try {
      this.logger.log('gRPC: Getting workflow status', {
        workflowInstanceId: data.workflowInstanceId
      });

      const status = await this.workflowOrchestratorService.getWorkflowStatus(
        data.workflowInstanceId
      );

      return {
        status,
        success: true
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to get workflow status', {
        workflowInstanceId: data.workflowInstanceId,
        error: error.message
      });

      return {
        status: null,
        success: false,
        error: {
          code: 'STATUS_RETRIEVAL_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * List workflows for insurer via gRPC
   */
  @GrpcMethod('OrchestrationService', 'ListWorkflows')
  async listWorkflows(data: { insurerRegistryId: string; gProductId?: string }) {
    try {
      this.logger.log('gRPC: Listing workflows', {
        insurerRegistryId: data.insurerRegistryId,
        gProductId: data.gProductId
      });

      const workflows = await this.workflowOrchestratorService.listWorkflows(
        data.insurerRegistryId,
        data.gProductId
      );

      return {
        workflows,
        success: true
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to list workflows', {
        insurerRegistryId: data.insurerRegistryId,
        error: error.message
      });

      return {
        workflows: [],
        success: false,
        error: {
          code: 'LIST_WORKFLOWS_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * Cancel workflow execution via gRPC
   */
  @GrpcMethod('OrchestrationService', 'CancelWorkflow')
  async cancelWorkflow(data: { workflowInstanceId: string; reason?: string }) {
    try {
      this.logger.log('gRPC: Cancelling workflow', {
        workflowInstanceId: data.workflowInstanceId,
        reason: data.reason
      });

      const result = await this.workflowOrchestratorService.cancelWorkflow(
        data.workflowInstanceId,
        data.reason
      );

      return {
        success: true,
        result
      };
    } catch (error) {
      this.logger.error('gRPC: Failed to cancel workflow', {
        workflowInstanceId: data.workflowInstanceId,
        error: error.message
      });

      return {
        success: false,
        error: {
          code: 'CANCEL_WORKFLOW_ERROR',
          message: error.message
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
    inputData?: Record<string, any>;
  }) {
    try {
      this.logger.log('gRPC: Retrying workflow step', {
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode
      });

      const result = await this.workflowOrchestratorService.retryWorkflowStep(
        data.workflowInstanceId,
        data.stepCode,
        data.inputData
      );

      return {
        success: true,
        result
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
          code: 'RETRY_STEP_ERROR',
          message: error.message
        }
      };
    }
  }
}
