import { Injectable, Logger } from '@nestjs/common';
import { StepExecutorService } from './step-executor.service';
import { PrismaService } from '../prisma/prisma.service';
import { DependencyEvaluationService } from './dependency-evaluation.service';
import { WorkflowPublisher } from './workflow.publisher';

@Injectable()
export class WorkflowExecutorService {
  private readonly logger = new Logger(WorkflowExecutorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stepExecutor: StepExecutorService,
    private readonly dependencyEvaluator: DependencyEvaluationService,
    private readonly workflowPublisher: WorkflowPublisher,
  ) { }

  /**
   * Execute workflow - runs steps in sequence or parallel based on isParallel flag
   */

  private shouldSkipStep(
    step: any,
    currentStepInput: Record<string, any>
  ): { skip: boolean; reason?: string } {

    const stepType = step.stepType?.code;

    // RC_VAAHAN_FETCH: skip if no vehicle number
    if (stepType === 'RC_VAAHAN_FETCH') {
      const vehicleNo = currentStepInput.registrationNo || currentStepInput.vehicleNo;
      if (!vehicleNo) {
        return { skip: true, reason: 'No vehicle number provided - skipping vaahan fetch' };
      }
    }

    return { skip: false };
  }

  // async executeWorkflow(
  //   workflowInstance: any,
  //   workflowDefinition: any,
  //   workFlowInPut: Record<string, any>
  // ) {
  //   try {
  //     this.logger.log('Starting workflow execution', {
  //       workflowInstanceId: workflowInstance.id,
  //       stepCount: workflowDefinition.steps?.length || 0
  //     });

  //     let currentStepInput = workFlowInPut;
  //     let aggregatedOutput: Record<string, any> = {};
  //    let hasAsyncSteps = false; 
  //   let totalQueuedSteps = 0;


  //     const executionContext: Record<string, any> = {
  //       workflowInstanceId: workflowInstance.id,
  //       insurerRegistryId: workflowInstance.iRegistryId
  //     };
  //     console.log('executionContext', executionContext);

  //     // Sort steps by stepOrder to ensure correct execution sequence
  //     const orderedSteps = (workflowDefinition.steps || []).sort((a, b) => {
  //       const orderA = a.stepOrder ?? Number.MAX_SAFE_INTEGER;
  //       const orderB = b.stepOrder ?? Number.MAX_SAFE_INTEGER;
  //       return orderA - orderB;
  //     });

  //     this.logger.debug('Steps ordered for execution', {
  //       stepCount: orderedSteps.length,
  //       stepSequence: orderedSteps.map(s => ({
  //         code: s.stepCode,
  //         order: s.stepOrder,
  //         type: s.stepType?.code,
  //         isParallel: s.isParallel
  //       }))
  //     });

  //     // Group steps by execution batches (parallel groups)
  //     const executionBatches = this.groupStepsForParallelExecution(orderedSteps);

  //     this.logger.debug('Execution batches created', {
  //       batchCount: executionBatches.length,
  //       batches: executionBatches.map(batch => ({
  //         stepCount: batch.length,
  //         isParallel: batch.length > 1,
  //         steps: batch.map(s => ({ code: s.stepCode, order: s.stepOrder, parallel: s.isParallel }))
  //       }))
  //     });

  //     // Execute batches sequentially, but steps within each batch run in parallel
  //     for (const batch of executionBatches) {
  //       if (batch.length === 1) {
  //         // Single step - execute normally
  //         const step = batch[0];
  //         const result = await this.executeStep(
  //           step,
  //           workflowInstance.id,
  //           currentStepInput,
  //           executionContext
  //         );

  //         if (!result.success && !step.isOptional) {
  //           return {
  //             success: false,
  //             outputData: null,
  //             error: result.error
  //           };
  //         }

  //         // Update input for next batch and aggregate output
  //         if (result.success && result.outputData) {
  //           currentStepInput = {
  //             ...currentStepInput,
  //             ...result.outputData
  //           };
  //           //  Store step output with stepCode as key
  //           aggregatedOutput[step.stepCode] = result.outputData;
  //           executionContext[step.stepCode] = result.outputData;
  //         }
  //       } else {
  //         // Multiple steps - execute in parallel (using RabbitMQ)
  //         const batchResult = await this.executeParallelSteps(
  //           batch,
  //           workflowInstance.id,
  //           currentStepInput,
  //           executionContext
  //         );

  //         if (!batchResult.success) {
  //           return {
  //             success: false,
  //             outputData: null,
  //             error: batchResult.error
  //           };
  //         }

  //      if (batchResult.metadata?.mode === 'async') {
  //         hasAsyncSteps = true;
  //         totalQueuedSteps += batchResult.metadata.queuedSteps;
  //       }
  //     }
  //   }

  //    this.logger.log('Workflow execution completed', {
  //     workflowInstanceId: workflowInstance.id,
  //     hasAsyncSteps,
  //     totalQueuedSteps,
  //   });

  //     return {
  //       success: true,
  //       outputData: aggregatedOutput,
  //       error: null,
  //         metadata: hasAsyncSteps ? {
  //       mode: 'async',
  //       queuedSteps: totalQueuedSteps,
  //       totalSteps: orderedSteps.length,
  //     } : {
  //       mode: 'sync',
  //     }
  //     };

  //   } catch (error) {
  //     this.logger.error('Workflow execution failed', {
  //       workflowInstanceId: workflowInstance.id,
  //       error: error.message,
  //       stack: error.stack
  //     });

  //     return {
  //       success: false,
  //       outputData: null,
  //       error: {
  //         code: 'WORKFLOW_EXECUTION_ERROR',
  //         message: error.message
  //       }
  //     };
  //   }
  // }
  async executeWorkflow(
    workflowInstance: any,
    workflowDefinition: any,
    workFlowInPut: Record<string, any>
  ) {
    try {
      this.logger.log('Starting workflow execution', {
        workflowInstanceId: workflowInstance.id,
      });

      let currentStepInput = workFlowInPut;
      let aggregatedOutput: Record<string, any> = {};
      const completedSteps = new Map<string, any>();
      const failedSteps = new Set<string>();
      let lastError: any = null;

      const executionContext: Record<string, any> = {
        workflowInstanceId: workflowInstance.id,
        insurerRegistryId: workflowInstance.iRegistryId,
      };

      const filteredSteps = (workflowDefinition.steps || []).filter((step: any) => {
        if (!step.iRegistryId) return true;
        return step.iRegistryId === workflowInstance.iRegistryId;
      });

      console.log('filteredSteps', filteredSteps);

      if (filteredSteps.length === 0) {
        throw new Error('No steps found for selected insurer');
      }      

      const orderedSteps = filteredSteps.sort((a: any, b: any) => {
        const orderA = a.stepOrder ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.stepOrder ?? Number.MAX_SAFE_INTEGER;
        return orderA - orderB;
      });

      const executionBatches = this.groupStepsForParallelExecution(orderedSteps);

      for (const batch of executionBatches) {

        if (batch.length === 1) {
          const step = batch[0];

          const depCheck = this.areDependenciesSatisfied(
            step, completedSteps, failedSteps, workflowInstance
          );

          if (!depCheck.satisfied) {
            this.logger.warn(
              `Step ${step.stepCode} skipped - dependency failed: ${depCheck.reason}`
            );
            failedSteps.add(step.stepCode);
            if (!step.isOptional) {
              lastError = { code: 'DEPENDENCY_FAILED', message: depCheck.reason };
            }
            continue;
          }

          const result = await this.executeStep(
            step,
            workflowInstance.id,
            currentStepInput,
            executionContext
          );

          if (!result.success) {
            failedSteps.add(step.stepCode);
            if (!step.isOptional) {
              lastError = result.error;
            }
            continue;
          }

          if (result.outputData) {
            currentStepInput = { ...currentStepInput, ...result.outputData };
            aggregatedOutput[step.stepCode] = result.outputData;
            executionContext[step.stepCode] = result.outputData;
            completedSteps.set(step.stepCode, result.outputData);
          } else {
            completedSteps.set(step.stepCode, null);
          }

        } else {
          const parallelResults = await Promise.all(
            batch.map(async (step: any) => {

              const depCheck = this.areDependenciesSatisfied(
                step, completedSteps, failedSteps, workflowInstance
              );

              if (!depCheck.satisfied) {
                return {
                  step,
                  result: {
                    success: false,
                    outputData: null,
                    error: { code: 'DEPENDENCY_FAILED', message: depCheck.reason },
                  },
                };
              }

              const result = await this.executeStep(
                step,
                workflowInstance.id,
                currentStepInput,
                executionContext
              );

              return { step, result };
            })
          );

          for (const { step, result } of parallelResults) {
            if (!result.success) {
              this.logger.warn(
                `Parallel step ${step.stepCode} failed - ${step.isOptional ? 'optional' : 'required'}, continuing`,
                { error: result.error }
              );
              failedSteps.add(step.stepCode);
              if (!step.isOptional) {
                lastError = result.error;
              }
              continue;
            }

            if (result.outputData) {
              aggregatedOutput[step.stepCode] = result.outputData;
              executionContext[step.stepCode] = result.outputData;
              completedSteps.set(step.stepCode, result.outputData);
            } else {
              completedSteps.set(step.stepCode, null);
            }
          }
        }
      }

      const hasRequiredFailures = lastError !== null;

      this.logger.log('Workflow execution completed', {
        workflowInstanceId: workflowInstance.id,
        completedSteps: [...completedSteps.keys()],
        failedSteps: [...failedSteps],
        success: !hasRequiredFailures,
      });

      return {
        success: !hasRequiredFailures,
        outputData: aggregatedOutput,
        error: lastError ?? null,
      };

    } catch (error) {
      this.logger.error('Workflow execution failed', {
        workflowInstanceId: workflowInstance.id,
        error: error.message,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: 'WORKFLOW_EXECUTION_ERROR',
          message: error.message,
        },
      };
    }
  }
  private areDependenciesSatisfied(
    step: any,
    completedSteps: Map<string, any>,
    failedSteps: Set<string>,
    workflowInstance: any
  ): { satisfied: boolean; reason?: string } {

    if (!step.dependencies || step.dependencies.length === 0) {
      return { satisfied: true };
    }

    for (const dependency of step.dependencies) {

      if (
        dependency.iRegistryId &&
        dependency.iRegistryId !== workflowInstance.iRegistryId
      ) {
        continue;
      }

      const dependsOnStepCode = dependency.dependsOnStep?.stepCode;

      if (!dependsOnStepCode) {
        this.logger.warn('Dependency missing dependsOnStep.stepCode - skipping', {
          stepCode: step.stepCode,
          dependencyId: dependency.id,
        });
        continue;
      }

      // Case 1: dependency step FAILED → block this step
      if (failedSteps.has(dependsOnStepCode)) {
        return {
          satisfied: false,
          reason: `Dependency step "${dependsOnStepCode}" failed for step "${step.stepCode}"`,
        };
      }

      // Case 2: dependency step NOT YET RUN → block this step
      if (!completedSteps.has(dependsOnStepCode)) {
        this.logger.warn('Dependency not yet completed', {
          step: step.stepCode,
          waitingFor: dependsOnStepCode,
          completedSoFar: [...completedSteps.keys()],
        });
        return {
          satisfied: false,
          reason: `Dependency step "${dependsOnStepCode}" has not completed yet for step "${step.stepCode}"`,
        };
      }

      // Case 3: dependency completed (even null output = skipped) → OK, continue
    }

    return { satisfied: true };
  }
  /**
   * Group consecutive steps with isParallel=true together into batches
   */
  private groupStepsForParallelExecution(steps: any[]): any[][] {
    if (!steps || steps.length === 0) return [];

    const batches: any[][] = [];
    let parallelBatch: any[] = [];

    for (const step of steps) {
      const isParallel = step.isParallel ?? false;

      if (isParallel) {
        // Collect parallel steps together
        parallelBatch.push(step);
      } else {
        // Flush any accumulated parallel batch first
        if (parallelBatch.length > 0) {
          batches.push(parallelBatch);
          parallelBatch = [];
        }
        // Each sequential step is its own solo batch
        batches.push([step]);
      }
    }

    // Flush remaining parallel batch
    if (parallelBatch.length > 0) {
      batches.push(parallelBatch);
    }

    this.logger.debug('Grouped steps into batches', {
      totalBatches: batches.length,
      batches: batches.map((b, i) => ({
        batchIndex: i,
        isParallel: b.length > 1 || (b[0]?.isParallel ?? false),
        steps: b.map(s => s.stepCode)
      }))
    });

    return batches;
  }
  // private groupStepsForParallelExecution(steps: any[]): any[][] {
  //   if (!steps || steps.length === 0) return [];

  //   const batches: any[][] = [];
  //   let currentBatch: any[] = [];

  //   for (const step of steps) {
  //     const isParallel = step.isParallel ?? false;

  //     if (!isParallel) {
  //       // ✅ Sequential step: flush current parallel batch, then add as solo batch
  //       if (currentBatch.length > 0) {
  //         batches.push(currentBatch);
  //         currentBatch = [];
  //       }
  //       batches.push([step]); // Each sequential step is its own batch
  //     } else {
  //       // ✅ Parallel step: group together
  //       currentBatch.push(step);
  //     }
  //   }
  // console.log(currentBatch,"currentBatchcurrentBatchcurrentBatch")
  //   // Flush remaining parallel batch
  //   if (currentBatch.length > 0) {
  //     batches.push(currentBatch);
  //   }

  //   return batches;
  // }
  /**
   * Execute multiple steps in parallel using RabbitMQ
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
    metadata?: {
      mode: 'async' | 'sync';
      queuedSteps: number;
      totalSteps: number;
      stepCodes: string[];
      message: string;
    };
  }> {
    this.logger.log('🚀 Queueing steps for parallel execution via RabbitMQ', {
      stepCount: steps.length,
      stepCodes: steps.map(s => s.stepCode)
    });

    try {
      // STEP 1: Create ALL step instances FIRST
      // const stepInstances = await Promise.all(
      //   steps.map(async (step) => {
      //     const instance = await this.createStepInstance(workflowInstanceId, step.id);
      //     this.logger.debug('Step instance created for parallel execution', {
      //       stepCode: step.stepCode,
      //       stepInstanceId: instance.id
      //     });
      //     return { step, instance };
      //   })
      // );
      const stepInstances = await Promise.all(
        steps
          .filter(step => {
            const skipCheck = this.shouldSkipStep(step, currentStepInput);
            if (skipCheck.skip) {
              this.logger.log(`Skipping parallel step ${step.stepCode} - ${skipCheck.reason}`);
              return false;
            }
            return true;
          })
          .map(async (step) => {
            const instance = await this.createStepInstance(workflowInstanceId, step.id);
            return { step, instance };
          })
      );
      // STEP 2: Evaluate dependencies for each step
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

      // STEP 3: Filter out steps with unmet dependencies and prepare messages
      const messagesToPublish: any[] = [];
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
          // Dependencies satisfied - prepare message for RabbitMQ
          messagesToPublish.push({
            workflowInstanceId,
            stepId: step.id,
            stepInstanceId: instance.id,
            stepCode: step.stepCode,
            stepType: step.stepType?.code,
            input: currentStepInput,
            executionContext,
            config: step.config,
            isOptional: step.isOptional || false,
          });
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

      // STEP 4: Publish all messages to RabbitMQ
      if (messagesToPublish.length > 0) {
        await this.workflowPublisher.publishBatchSteps(messagesToPublish);

        this.logger.log('✅ Steps successfully queued to RabbitMQ', {
          count: messagesToPublish.length,
          stepCodes: messagesToPublish.map(m => m.stepCode),
        });
      }

      // ✅ Return immediately - Worker will process steps asynchronously
      // Client should poll for results using workflow status endpoint
      this.logger.log('Parallel steps queued - execution will continue in background', {
        totalSteps: steps.length,
        queuedSteps: messagesToPublish.length,
        skippedSteps: skippedSteps.length,
      });

      return {
        success: true,
        outputs: {}, // Empty for now - worker will update DB with actual results
        metadata: {
          mode: 'async',
          queuedSteps: messagesToPublish.length,
          totalSteps: steps.length,
          stepCodes: messagesToPublish.map(m => m.stepCode),
          message: `${messagesToPublish.length} step(s) queued for background processing. Poll /workflows/${workflowInstanceId}/completion for status.`,
        },
      };

    } catch (error) {
      this.logger.error('Failed to queue parallel steps to RabbitMQ', {
        error: error.message,
        stack: error.stack
      });

      return {
        success: false,
        error: {
          code: 'QUEUE_ERROR',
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
    const skipCheck = this.shouldSkipStep(step, currentStepInput);
    if (skipCheck.skip) {
      this.logger.log(`Skipping step ${step.stepCode} - ${skipCheck.reason}`, {
        stepCode: step.stepCode,
        stepType: step.stepType?.code,
      });
      return { success: true, outputData: null };
    }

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

    // Create step instance now that dependencies are satisfied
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
  // private async createStepInstance(
  //   workflowInstanceId: string,
  //   workflowStepId: string
  // ) {
  //   try {
  //     const stepInstance = await this.prisma.workflowStepInstance.create({
  //       data: {
  //         workflowInstanceId,
  //         workflowStepId,
  //         stepStatus: "pending",
  //         retryCount: 0,
  //         startedAt: new Date()
  //       }
  //     });
  //     return stepInstance;
  //   } catch (error) {
  //     this.logger.error('Failed to create step instance', {
  //       workflowInstanceId,
  //       workflowStepId,
  //       error: error.message
  //     });
  //     throw error;
  //   }
  // }
  private async createStepInstance(
    workflowInstanceId: string,
    workflowStepId: string
  ) {
    try {
      const existing = await this.prisma.workflowStepInstance.findFirst({
        where: { workflowInstanceId, workflowStepId },
      });

      if (existing) {
        // Reset for re-execution on resume
        return await this.prisma.workflowStepInstance.update({
          where: { id: existing.id },
          data: {
            workflowInstanceId,
            workflowStepId,
            stepStatus: 'pending',
            retryCount: 0,
            startedAt: new Date(),
          },
        });
      }

      return await this.prisma.workflowStepInstance.create({
        data: {
          workflowInstanceId,
          workflowStepId,
          stepStatus: 'pending',
          retryCount: 0,
          startedAt: new Date(),
        },
      });
    } catch (error) {
      this.logger.error('Failed to create/update step instance', {
        workflowInstanceId,
        workflowStepId,
        error: error.message,
      });
      throw error;
    }
  }
  /**
   * Update step instance with result
   */
  private async updateStepInstance(stepInstanceId: string, result: any) {
    try {

      const isSuccess = result.success === true &&
        (result?.metadata?.statusCode == null || result?.metadata?.statusCode < 400);

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstanceId },
        data: {
          stepStatus: isSuccess ? 'completed' : 'failed',
          outputData: result.outputData ?? undefined,
          errorMessage: !isSuccess ? result?.outputData?.message : null,
          completedAt: new Date()
        }
      });

    } catch (error) {
      this.logger.error('Failed to update step instance', {
        stepInstanceId,
        error: error.message
      });
    }
  }
}
