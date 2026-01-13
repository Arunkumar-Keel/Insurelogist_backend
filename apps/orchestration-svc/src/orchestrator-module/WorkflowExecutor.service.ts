import { Injectable, Logger } from '@nestjs/common';
import { StepExecutorService } from './step-executor.service';
import { PrismaService } from '../prisma/prisma.service';
 
@Injectable()
export class WorkflowExecutorService {
  private readonly logger = new Logger(WorkflowExecutorService.name);
 
  constructor(
    private readonly prisma: PrismaService,
    private readonly stepExecutor: StepExecutorService
  ) {}
 
  /**
   * Execute workflow - runs all steps in sequence
   */
  async executeWorkflow(
    workflowInstance: any,
    workflowDefinition: any,
    workFlowInPut: Record<string, any>
  ) {
    try {
      this.logger.log('Starting workflow execution', {
        workflowInstanceId: workflowInstance.id,
        stepCount: workflowDefinition.steps?.length || 0
      });

      console.log('workflowInstanceworkflowInstance', workflowInstance);
      console.log('workflowDefinitionworkflowDefinition', workflowDefinition);

      let currentStepInput = workFlowInPut;
      let lastStepOutput: any = null;
      const executionContext: Record<string, any> = {
        workflowInstanceId: workflowInstance.id,
        insurerRegistryId: workflowInstance.iRegistryId
      };

      console.log('executionContextexecutionContext', executionContext);
      
      
      // CRITICAL FIX: Sort steps by stepOrder to ensure correct execution sequence
      const orderedSteps = (workflowDefinition.steps || []).sort((a, b) => {
        const orderA = a.stepOrder ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.stepOrder ?? Number.MAX_SAFE_INTEGER;
        return orderA - orderB;
      });

      this.logger.debug('Steps ordered for execution', {
        stepCount: orderedSteps.length,
        stepSequence: orderedSteps.map(s => ({
          code: s.stepCode,
          order: s.stepOrder,
          type: s.stepType?.code
        }))
      });
       
      // Execute steps in order
      for (const step of orderedSteps) {
        this.logger.debug('Executing step', {
          stepCode: step.stepCode,
          stepOrder: step.stepOrder,
          stepType: step.stepType?.code
        });
 
        // Check dependencies before executing
        const canExecute = await this.checkStepDependencies(
          step,
          workflowInstance.id
        );
 
        if (!canExecute) {
          this.logger.warn('Step dependencies not met, skipping', {
            stepCode: step.stepCode
          });
          continue;
        }
 
        // Create step instance
        const stepInstance = await this.createStepInstance(
          workflowInstance.id,
          step.id
        );
 
        // Execute step with execution context
        const stepResult = await this.stepExecutor.executeStep(
          stepInstance,
          step,
          currentStepInput,
          executionContext
        );
 
        // Update step instance with result
        await this.updateStepInstance(stepInstance.id, stepResult);
 
        // If step failed and not optional, stop workflow
        if (!stepResult.success && !step.isOptional) {
          this.logger.error('Step execution failed, stopping workflow', {
            stepCode: step.stepCode,
            stepOrder: step.stepOrder,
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
         
          // Update execution context
          executionContext[step.stepCode] = stepResult.outputData;
        }
        
        this.logger.debug('Step completed successfully', {
          stepCode: step.stepCode,
          stepOrder: step.stepOrder,
          hasOutput: !!stepResult.outputData
        });
      }
 
      this.logger.log('Workflow execution completed successfully', {
        workflowInstanceId: workflowInstance.id,
        totalSteps: orderedSteps.length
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
   * Check if step dependencies are satisfied
   */
  private async checkStepDependencies(
    step: any,
    workflowInstanceId: string
  ): Promise<boolean> {
    if (!step.dependencies || step.dependencies.length === 0) {
      return true;
    }

    for (const dependency of step.dependencies) {
      const dependentStepInstance =
        await this.prisma.workflowStepInstance.findFirst({
          where: {
            workflowInstanceId,
            workflowStepId: dependency.dependsOnStepId,
            isDeleted: false
          }
        });

      if (!dependentStepInstance) {
        this.logger.warn('Dependent step not found', {
          dependsOnStepId: dependency.dependsOnStepId
        });
        return false;
      }

      const dependencyTypeName = dependency.dependencyType?.keyName;

      switch (dependencyTypeName) {
        case 'prerequisite':
        case 'conditional':
        default:
          if (dependentStepInstance.stepStatus !== 'completed') {
            this.logger.debug('Dependency not satisfied', {
              stepCode: step.stepCode,
              dependsOnStepId: dependency.dependsOnStepId,
              currentStatus: dependentStepInstance.stepStatus,
              requiredStatus: 'completed'
            });
            return false;
          }
      }
    }

    return true;
  }
 
  /**
   * Create step instance in database
   */
  private async createStepInstance(
    workflowInstanceId: string,
    workflowStepId: string
  ) {
    try {
      const stepInstance = await this.prisma.workflowStepInstance.create({
        data: {
          workflowInstanceId,
          workflowStepId,
          stepStatus: "pending",
          retryCount: 0,
          startedAt: new Date()
        }
      });
 
      return stepInstance;
    } catch (error) {
      this.logger.error('Failed to create step instance', {
        workflowInstanceId,
        workflowStepId,
        error: error.message
      });
      throw error;
    }
  }
 
  /**
   * Update step instance with result
   */
  private async updateStepInstance(stepInstanceId: string, result: any) {
    try {
      const statusKeyName = result.success ? 'completed' : 'failed';
      const status = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: statusKeyName,
          category: {
            categoryName: 'WorkflowStepStatus'
          },
          isActive: true,
          isDeleted: false
        }
      });
 
      if (!status) {
        this.logger.warn(`Status "${statusKeyName}" not found, skipping update`);
        return;
      }
 
      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstanceId },
        data: {
          stepStatus: result.success ? 'completed' : 'failed',
          outputData: result.outputData || undefined,
          errorMessage: result.error?.message || null,
          completedAt: new Date()
        }
      });
    } catch (error) {
      this.logger.error('Failed to update step instance', {
        stepInstanceId,
        error: error.message
      });
      // Don't throw - this is cleanup
    }
  }
}