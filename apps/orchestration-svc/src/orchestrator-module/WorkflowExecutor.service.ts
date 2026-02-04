import { Injectable, Logger } from '@nestjs/common';
import { StepExecutorService } from './step-executor.service';
import { PrismaService } from '../prisma/prisma.service';
 import { DependencyEvaluationService } from './dependency-evaluation.service'; // ✅ ADD THIS

@Injectable()
export class WorkflowExecutorService {
  private readonly logger = new Logger(WorkflowExecutorService.name);
 
  constructor(
    private readonly prisma: PrismaService,
    private readonly stepExecutor: StepExecutorService,
   private readonly dependencyEvaluator: DependencyEvaluationService // ✅ ADD THIS

  ) {}
 
  /**
   * Execute workflow - runs steps in sequence or parallel based on isParallel flag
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
      
      let currentStepInput = workFlowInPut;
      let lastStepOutput: any = null;
      const executionContext: Record<string, any> = {
        workflowInstanceId: workflowInstance.id,
        insurerRegistryId: workflowInstance.iRegistryId
      };

      console.log('executionContext', executionContext);
      
      // Sort steps by stepOrder to ensure correct execution sequence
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
          type: s.stepType?.code,
          isParallel: s.isParallel
        }))
      });

      // Group steps by execution batches (parallel groups)
      const executionBatches = this.groupStepsForParallelExecution(orderedSteps);

      this.logger.debug('Execution batches created', {
        batchCount: executionBatches.length,
        batches: executionBatches.map(batch => ({
          stepCount: batch.length,
          isParallel: batch.length > 1,
          steps: batch.map(s => ({ code: s.stepCode, order: s.stepOrder, parallel: s.isParallel }))
        }))
      });

      // Execute batches sequentially, but steps within each batch run in parallel
      for (const batch of executionBatches) {
        this.logger.debug('Executing batch', {
          stepCount: batch.length,
          isParallel: batch.length > 1,
          stepCodes: batch.map(s => s.stepCode)
        });

        if (batch.length === 1) {
          // Single step - execute normally
          const step = batch[0];
          const result = await this.executeStep(
            step,
            workflowInstance.id,
            currentStepInput,
            executionContext
          );

          if (!result.success && !step.isOptional) {
            return {
              success: false,
              outputData: null,
              error: result.error
            };
          }

          // Update input for next batch
          if (result.success && result.outputData) {
            currentStepInput = {
              ...currentStepInput,
              ...result.outputData
            };
            lastStepOutput = result.outputData;
            executionContext[step.stepCode] = result.outputData;
          }
        } else {
          // Multiple steps - execute in parallel
          const batchResult = await this.executeParallelSteps(
            batch,
            workflowInstance.id,
            currentStepInput,
            executionContext
          );

          if (!batchResult.success) {
            return {
              success: false,
              outputData: null,
              error: batchResult.error
            };
          }

          // Merge all outputs from parallel steps
          if (batchResult.outputs) {
            for (const [stepCode, output] of Object.entries(batchResult.outputs)) {
              if (output) {
                currentStepInput = {
                  ...currentStepInput,
                  ...output
                };
                executionContext[stepCode] = output;
              }
            }
            // Use the last successful output as the batch output
            const successfulOutputs = Object.values(batchResult.outputs).filter(o => o !== null);
            if (successfulOutputs.length > 0) {
              lastStepOutput = successfulOutputs[successfulOutputs.length - 1];
            }
          }
        }
      }
 
      this.logger.log('Workflow execution completed successfully', {
        workflowInstanceId: workflowInstance.id,
        totalSteps: orderedSteps.length,
        totalBatches: executionBatches.length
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
   * Group consecutive steps with isParallel=true together into batches
   * 
   * Example Input:
   *   Step 1: isParallel=true
   *   Step 2: isParallel=true  
   *   Step 3: isParallel=true
   *   Step 4: isParallel=false
   *   Step 5: isParallel=true
   *   Step 6: isParallel=true
   * 
   * Output Batches:
   *   Batch 1: [Step 1, Step 2, Step 3]  <- Parallel
   *   Batch 2: [Step 4]                   <- Sequential
   *   Batch 3: [Step 5, Step 6]           <- Parallel
   */
  private groupStepsForParallelExecution(steps: any[]): any[][] {
    if (!steps || steps.length === 0) {
      return [];
    }

    const batches: any[][] = [];
    let currentBatch: any[] = [];
    let currentBatchIsParallel: boolean | null = null;

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const isParallel = step.isParallel ?? false;

      // First step - start a new batch
      if (currentBatch.length === 0) {
        currentBatch.push(step);
        currentBatchIsParallel = isParallel;
      }
      // Same parallel mode - add to current batch
      else if (isParallel === currentBatchIsParallel) {
        currentBatch.push(step);
      }
      // Different parallel mode - close current batch and start new one
      else {
        batches.push(currentBatch);
        currentBatch = [step];
        currentBatchIsParallel = isParallel;
      }
    }

    // Add the last batch
    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    return batches;
  }

/**
 * Execute multiple steps in parallel
 */
private async executeParallelSteps(
  steps: any[],
  workflowInstanceId: string,
  currentStepInput: Record<string, any>,
  executionContext: Record<string, any>
): Promise<{
  success: boolean;
  outputs?: Record<string, any>;
  error?: any;
}> {
  this.logger.log('Executing steps in parallel', {
    stepCount: steps.length,
    stepCodes: steps.map(s => s.stepCode)
  });

  try {
    // STEP 1: Create ALL step instances FIRST
    // This ensures instances exist for dependency checking
    const stepInstances = await Promise.all(
      steps.map(async (step) => {
        const instance = await this.createStepInstance(workflowInstanceId, step.id);
        this.logger.debug('Step instance created for parallel execution', {
          stepCode: step.stepCode,
          stepInstanceId: instance.id
        });
        return { step, instance };
      })
    );

    // STEP 2: Evaluate dependencies for each step
    // Now all instances exist, so dependency checks can find them
    const dependencyChecks = await Promise.all(
      stepInstances.map(async ({ step, instance }) => {
        const dependencyResult = await this.dependencyEvaluator.evaluateStepDependencies(
          step,
          workflowInstanceId,
          executionContext
        );
        return { step, instance, dependencyResult };
      })
    );

    // STEP 3: Filter out steps with unmet dependencies
    const stepsToExecute: any[] = [];
    const skippedSteps: any[] = [];

    for (const { step, instance, dependencyResult } of dependencyChecks) {
      if (!dependencyResult.canExecute) {
        this.logger.warn('Skipping step in parallel execution - dependencies not met', {
          stepCode: step.stepCode,
          reason: dependencyResult.reason,
          failedDependencies: dependencyResult.failedDependencies
        });

        if (!step.isOptional) {
          // Required step can't execute - this is a failure
          skippedSteps.push({
            step,
            instance,
            error: {
              code: 'DEPENDENCIES_NOT_MET',
              message: dependencyResult.reason || `Dependencies not met for step: ${step.stepCode}`,
              details: dependencyResult.failedDependencies
            }
          });
        } else {
          // Optional step - mark as skipped but don't fail
          await this.updateStepInstance(instance.id, {
            success: true,
            outputData: null,
            metadata: { skipped: true, reason: 'Dependencies not met (optional)' }
          });
        }
      } else {
        // Dependencies satisfied - can execute
        stepsToExecute.push({ step, instance });
      }
    }

    // Check if any required steps failed dependency checks
    if (skippedSteps.length > 0) {
      this.logger.error('Parallel step execution failed - dependencies not met', {
        failedSteps: skippedSteps.map(s => ({
          stepCode: s.step.stepCode,
          error: s.error
        }))
      });

      // Update failed instances
      await Promise.all(
        skippedSteps.map(({ instance, error }) =>
          this.updateStepInstance(instance.id, {
            success: false,
            outputData: null,
            error
          })
        )
      );

      return {
        success: false,
        error: {
          code: 'PARALLEL_EXECUTION_FAILED',
          message: `${skippedSteps.length} required step(s) failed dependency checks`,
          failures: skippedSteps.map(s => ({
            stepCode: s.step.stepCode,
            error: s.error
          }))
        }
      };
    }

    // STEP 4: Execute all steps that passed dependency checks
    const executionPromises = stepsToExecute.map(({ step, instance }) =>
      this.stepExecutor.executeStep(
        instance,
        step,
        currentStepInput,
        executionContext
      )
        .then(async (result) => {
          await this.updateStepInstance(instance.id, result);
          return { step, instance, result };
        })
        .catch(async (error) => {
          const errorResult = {
            success: false,
            outputData: null,
            error: { code: 'STEP_EXECUTION_ERROR', message: error.message }
          };
          await this.updateStepInstance(instance.id, errorResult);
          return { step, instance, result: errorResult };
        })
    );

    const results = await Promise.all(executionPromises);

    // Check for failures in required (non-optional) steps
    const failures = results.filter(r => !r.result.success && !r.step.isOptional);

    if (failures.length > 0) {
      this.logger.error('Parallel step execution failed', {
        failedSteps: failures.map(f => ({
          stepCode: f.step.stepCode,
          error: f.result.error
        }))
      });

      return {
        success: false,
        error: {
          code: 'PARALLEL_EXECUTION_FAILED',
          message: `${failures.length} required step(s) failed`,
          failures: failures.map(f => ({
            stepCode: f.step.stepCode,
            error: f.result.error
          }))
        }
      };
    }

    // Collect outputs from successful steps
    const outputs: Record<string, any> = {};
    for (const { step, result } of results) {
      if (result.success && result.outputData) {
        outputs[step.stepCode] = result.outputData;
      }
    }

    this.logger.log('Parallel steps completed successfully', {
      totalSteps: steps.length,
      executedSteps: stepsToExecute.length,
      successfulSteps: results.filter(r => r.result.success).length,
      optionalFailures: results.filter(r => !r.result.success && r.step.isOptional).length
    });

    return {
      success: true,
      outputs
    };

  } catch (error) {
    this.logger.error('Parallel execution error', {
      error: error.message,
      stack: error.stack
    });

    return {
      success: false,
      error: {
        code: 'PARALLEL_EXECUTION_ERROR',
        message: error.message
      }
    };
  }
}
  /**
   * Execute a single step (with dependency checking)
   */
  private async executeStep(
    step: any,
    workflowInstanceId: string,
    currentStepInput: Record<string, any>,
    executionContext: Record<string, any>
  ): Promise<{
    success: boolean;
    outputData: any;
    error?: any;
  }> {
    this.logger.debug('Executing step', {
      stepCode: step.stepCode,
      stepOrder: step.stepOrder
    });

    // Check dependencies before creating instance
    const dependencyResult = await this.dependencyEvaluator.evaluateStepDependencies(
      step,
      workflowInstanceId,
      executionContext
    );

    if (!dependencyResult.canExecute) {
      this.logger.warn('Step dependencies not satisfied', {
        stepCode: step.stepCode,
        reason: dependencyResult.reason,
        failedDependencies: dependencyResult.failedDependencies
      });
      
      if (!step.isOptional) {
        return {
          success: false,
          outputData: null,
          error: {
            code: 'DEPENDENCIES_NOT_MET',
            message: dependencyResult.reason || `Dependencies not met for step: ${step.stepCode}`,
            details: dependencyResult.failedDependencies
          }
        };
      }
      
      // Optional step with unmet dependencies - skip it
      this.logger.debug('Skipping optional step with unmet dependencies', {
        stepCode: step.stepCode
      });
      
      return {
        success: true,
        outputData: null
      };
    }

    //  Create step instance now that dependencies are satisfied
    const stepInstance = await this.createStepInstance(workflowInstanceId, step.id);

    this.logger.debug('Step instance created', {
      stepCode: step.stepCode,
      stepInstanceId: stepInstance.id
    });

    // Execute step
    const stepResult: any = await this.stepExecutor.executeStep(
      stepInstance,
      step,
      currentStepInput,
      executionContext
    );

    // Update with result
    await this.updateStepInstance(stepInstance.id, stepResult);

    this.logger.debug('Step completed', {
      stepCode: step.stepCode,
      success: stepResult.success,
      hasOutput: !!stepResult.outputData
    });

    return stepResult;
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