import { Injectable, Logger } from '@nestjs/common';
import { StepExecutorService } from './step-executor.service';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class WorkflowExecutorService {
  private readonly logger = new Logger(WorkflowExecutorService.name);

  constructor(
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly stepExecutor: StepExecutorService
  ) {}

  /**
   * Execute workflow - runs all steps in sequence
   */
  async executeWorkflow(
    workflowInstance: any,
    workflowDefinition: any,
    inputData: Record<string, any>
  ) {
    try {
      this.logger.log('Starting workflow execution', {
        workflowInstanceId: workflowInstance.id,
        stepCount: workflowDefinition.steps?.length || 0
      });

      let currentStepInput = inputData;
      let lastStepOutput = null;

      // Execute steps in order
      for (const step of workflowDefinition.steps || []) {
        this.logger.debug('Executing step', {
          stepCode: step.step_code,
          stepOrder: step.step_order
        });

        // Create step instance
        const stepInstance = await this.createStepInstance(
          workflowInstance.id,
          step
        );

        // Execute step
        const stepResult = await this.stepExecutor.executeStep(
          stepInstance,
          step,
          currentStepInput
        );

        // Update step instance with result
        await this.updateStepInstance(stepInstance.id, stepResult);

        // If step failed and not optional, stop workflow
        if (!stepResult.success && !step.is_optional) {
          this.logger.error('Step execution failed, stopping workflow', {
            stepCode: step.step_code,
            error: stepResult.error
          });

          return {
            success: false,
            outputData: null,
            error: stepResult.error
          };
        }

        // Use step output as input for next step
        if (stepResult.success && stepResult.outputData) {
          currentStepInput = {
            ...currentStepInput,
            ...stepResult.outputData
          };
          lastStepOutput = stepResult.outputData;
        }
      }

      this.logger.log('Workflow execution completed successfully', {
        workflowInstanceId: workflowInstance.id
      });

      return {
        success: true,
        outputData: lastStepOutput,
        error: null
      };

    } catch (error) {
      this.logger.error('Workflow execution failed', {
        workflowInstanceId: workflowInstance.id,
        error: error.message,
        stack: error.stack
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: 'WORKFLOW_EXECUTION_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * Create step instance
   */
  private async createStepInstance(workflowInstanceId: string, step: any) {
    // Get status key-value ID for "pending"
    const pendingStatus = await this.prisma.apiEngineKeyValueStore.findFirst({
      where: {
        keyName: 'pending',
        category: {
          categoryName: 'workflow_step_status'
        }
      }
    });

    return await this.prisma.workflowStepInstance.create({
      data: {
        workflowInstanceId,
        workflowStepId: step.id,
        stepStatusId: pendingStatus?.id || 'pending',
        retryCount: 0
      }
    });
  }

  /**
   * Update step instance with result
   */
  private async updateStepInstance(stepInstanceId: string, result: any) {
    // Get status key-value ID
    const statusKeyName = result.success ? 'completed' : 'failed';
    const status = await this.prisma.apiEngineKeyValueStore.findFirst({
      where: {
        keyName: statusKeyName,
        category: {
          categoryName: 'workflow_step_status'
        }
      }
    });

    return await this.prisma.workflowStepInstance.update({
      where: { id: stepInstanceId },
      data: {
        stepStatusId: status?.id || statusKeyName,
        outputData: result.outputData,
        errorMessage: result.error?.message,
        completedAt: new Date(),
        updatedAt: new Date()
      }
    });
  }
}