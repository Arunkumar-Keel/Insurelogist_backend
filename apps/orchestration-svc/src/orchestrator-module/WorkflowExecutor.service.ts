import { Injectable, Logger } from "@nestjs/common";
import { StepExecutorService } from "./step-executor.service";
import { PrismaService } from "../prisma/prisma.service";
import { DependencyEvaluationService } from "./dependency-evaluation.service";
import { WorkflowPublisher } from "./workflow.publisher";
import { WorkflowCompletionService } from "./workflow-completion.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class WorkflowExecutorService {
  private readonly logger = new Logger(WorkflowExecutorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly stepExecutor: StepExecutorService,
    private readonly dependencyEvaluator: DependencyEvaluationService,
    private readonly workflowPublisher: WorkflowPublisher,
    private readonly workflowCompletionService: WorkflowCompletionService,
    private readonly grpcValidation: DynamicGrpcValidationService,
  ) {}

  /**
   * Execute workflow - runs steps in sequence or parallel based on isParallel flag
   */

  private async shouldSkipStep(
    step: any,
    currentStepInput: Record<string, any>,
    executionContext: Record<string, any> = {},
  ): Promise<{ skip: boolean; reason?: string }> {
    const stepType = step.stepType?.code;
    const stepCode = step.stepCode;

    // RC_VAAHAN_FETCH: skip if no vehicle number
    if (stepType === "RC_VAAHAN_FETCH") {
      const vehicleNo =
        currentStepInput.registrationNo || currentStepInput.vehicleNo;
      if (!vehicleNo) {
        return {
          skip: true,
          reason: "No vehicle number provided - skipping vaahan fetch",
        };
      }
    }
    if (stepCode === "CHOLA_IDV_CALC") {
      // Skip if IDV already provided
      if (currentStepInput.IDV) {
        return {
          skip: true,
          reason: "IDV already provided - skipping Chola IDV fetch",
        };
      }
      const idvValue =
        currentStepInput.IDV ??
        currentStepInput.idv ??
        currentStepInput.selectedIdv ??
        currentStepInput.vehicleIdv;

      if (idvValue !== undefined && idvValue !== null && idvValue !== "") {
        this.logger.log(
          "Skipping CHOLA_IDV_CALC - IDV already provided in input",
          {
            stepCode,
            idvValue,
          },
        );
        return {
          skip: true,
          reason: `IDV already provided (${idvValue}) - skipping Chola IDV calc`,
        };
      }
      // Skip if policy type is SATP
      if (currentStepInput.policyTypeId) {
        try {
          const policyTypeResponse = await this.grpcValidation.verify(
            "masters",
            "GetGeneralKeyValueStore",
            { id: currentStepInput.policyTypeId },
            "policyType",
            { returnData: true },
          );

          const policyType = policyTypeResponse?.keyName;

          if (policyType === "SATP") {
            return {
              skip: true,
              reason: "Policy type is SATP - skipping Chola IDV calc",
            };
          }
        } catch (error) {
          this.logger.warn(
            "Failed to resolve policyType for CHOLA_IDV_CALC skip check",
            {
              policyTypeId: currentStepInput.policyTypeId,
              error: error.message,
            },
          );
          // Don't skip if lookup fails — let the step run
        }
      }
    }

    // Evaluate dynamic configuration-based conditions
    try {
      if (stepType === "API_CALL") {
        const config =
          typeof step.config === "string"
            ? JSON.parse(step.config)
            : step.config || {};
        if (config.condition) {
          const evaluationContext = {
            ...currentStepInput,
            ...executionContext,
          };
          const conditionResult = this.stepExecutor.evaluateCondition(
            config.condition,
            evaluationContext,
          );

          if (!conditionResult) {
            this.logger.log(
              `Skipping step ${stepCode} due to dynamic condition`,
              {
                stepCode,
                condition: config.condition,
              },
            );
            return {
              skip: true,
              reason: `Condition not met: ${config.condition}`,
            };
          }
        }
      }
    } catch (err) {
      this.logger.warn(`Failed to parse or evaluate step config condition`, {
        stepCode,
        error: err.message,
      });
    }

    return { skip: false };
  }

  async executeWorkflow(
    workflowInstance: any,
    workflowDefinition: any,
    workFlowInPut: Record<string, any>,
  ) {
    try {
      this.logger.log("Starting workflow execution", {
        workflowInstanceId: workflowInstance.id,
      });

      let currentStepInput = workFlowInPut;
      let aggregatedOutput: Record<string, any> = {};
      const completedSteps = new Map<string, any>();
      const failedSteps = new Set<string>();
      let lastError: any = null;
      let hasAsyncSteps = false;

      const executionContext: Record<string, any> = {
        workflowInstanceId: workflowInstance.id,
        insurerRegistryId: workflowInstance.iRegistryId,
      };

      const filteredSteps = (workflowDefinition.steps || []).filter(
        (step: any) => {
          if (!step.iRegistryId) return true;
          return step.iRegistryId === workflowInstance.iRegistryId;
        },
      );

      if (!filteredSteps.length) {
        throw new Error("No steps found for selected insurer");
      }

      const orderedSteps = filteredSteps.sort((a: any, b: any) => {
        const orderA = a.stepOrder ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.stepOrder ?? Number.MAX_SAFE_INTEGER;
        return orderA - orderB;
      });

      // Ensure step instances exist for all steps upfront in database
      await Promise.all(
        filteredSteps.map(async (step: any) => {
          const existing = await this.prisma.workflowStepInstance.findFirst({
            where: {
              workflowInstanceId: workflowInstance.id,
              workflowStepId: step.id,
            },
          });
          if (!existing) {
            await this.prisma.workflowStepInstance.create({
              data: {
                workflowInstanceId: workflowInstance.id,
                workflowStepId: step.id,
                stepStatus: "pending",
                retryCount: 0,
                createdBy: workflowInstance.createdBy || "system",
              },
            });
          }
        }),
      );

      const executionBatches =
        this.groupStepsForParallelExecution(orderedSteps);

      let latestInstanceKey: string | undefined =
        workflowInstance.instanceKey || undefined;

      for (const batch of executionBatches) {
        // =========================
        // 🔹 SINGLE STEP (SYNC)
        // =========================
        if (batch.length === 1 && !batch[0].isParallel) {
          const step = batch[0];

          const depCheck = this.areDependenciesSatisfied(
            step,
            completedSteps,
            failedSteps,
            workflowInstance,
          );
          if (!depCheck.satisfied) {
            this.logger.warn(
              `Step ${step.stepCode} skipped - ${depCheck.reason}`,
            );
            failedSteps.add(step.stepCode);

            const existingInstance =
              await this.prisma.workflowStepInstance.findFirst({
                where: {
                  workflowInstanceId: workflowInstance.id,
                  workflowStepId: step.id,
                  isDeleted: false,
                },
              });
            if (existingInstance) {
              await this.prisma.workflowStepInstance.update({
                where: { id: existingInstance.id },
                data: {
                  stepStatus: step.isOptional ? "skipped" : "failed",
                  completedAt: new Date(),
                  errorMessage: depCheck.reason,
                },
              });
            }

            if (!step.isOptional) {
              lastError = {
                code: "DEPENDENCY_FAILED",
                message: depCheck.reason,
              };
            }
            continue;
          }

          const result = await this.executeStep(
            step,
            workflowInstance.id,
            currentStepInput,
            executionContext,
          );

          if (!result.success) {
            failedSteps.add(step.stepCode);
            if (!step.isOptional) {
              lastError = result.error;
            }
            continue;
          }

          if (result.outputData) {
            // Clean output: prevent empty strings ("") or null/undefined from clobbering existing valid non-empty values
            const cleanOutput: Record<string, any> = { ...result.outputData };
            for (const [k, v] of Object.entries(cleanOutput)) {
              if (
                (v === "" || v == null) &&
                currentStepInput[k] != null &&
                String(currentStepInput[k]).trim() !== ""
              ) {
                cleanOutput[k] = currentStepInput[k];
              }
            }
            currentStepInput = { ...currentStepInput, ...cleanOutput };
            aggregatedOutput[step.stepCode] = cleanOutput;
            executionContext[step.stepCode] = cleanOutput;
            completedSteps.set(step.stepCode, cleanOutput);
            if (cleanOutput?.instanceKey) {
              latestInstanceKey = String(cleanOutput.instanceKey);
            }
            if (
              (cleanOutput?.entityId || cleanOutput?.journeyId) &&
              !workflowInstance.entityId
            ) {
              const detectedEntityId = String(
                cleanOutput.entityId || cleanOutput.journeyId,
              );
              workflowInstance.entityId = detectedEntityId;
              await this.prisma.workflowInstance
                .update({
                  where: { id: workflowInstance.id },
                  data: { entityId: detectedEntityId },
                })
                .catch(() => {});
            }
          } else {
            completedSteps.set(step.stepCode, null);
          }

          // ⏸ Pause workflow if this is a FORM step AND it was just executed (not skipped)
          if (step.stepType?.code === "FORM" && !result.skipped) {
            this.logger.log(
              `Workflow paused after ${step.stepCode} to wait for user input`,
            );
            return {
              success: true,
              instanceKey: latestInstanceKey,
              entityId:
                workflowInstance.entityId ||
                (currentStepInput as any)?.entityId,
              outputData: aggregatedOutput,
              metadata: {
                mode: "sync",
                paused: true,
                pausedStep: step.stepCode,
              },
            };
          }
        }

        // =========================
        // 🔹 PARALLEL STEPS (RabbitMQ)
        // =========================
        else {
          const batchResult = await this.executeParallelSteps(
            batch,
            workflowInstance.id,
            currentStepInput,
            executionContext,
          );

          if (!batchResult.success) {
            lastError = batchResult.error;
            break;
          }

          if (batchResult.metadata?.mode === "async") {
            hasAsyncSteps = true;

            batch.forEach((step: any) => {
              completedSteps.set(step.stepCode, { status: "QUEUED" });
            });
          }
        }
      }

      const hasRequiredFailures = lastError !== null;

      this.logger.log("Workflow execution completed", {
        workflowInstanceId: workflowInstance.id,
        success: !hasRequiredFailures,
        hasAsyncSteps,
        completedSteps: [...completedSteps.keys()],
        failedSteps: [...failedSteps],
      });

      return {
        success: !hasRequiredFailures,
        instanceKey: latestInstanceKey,
        entityId:
          workflowInstance.entityId ||
          (currentStepInput as any)?.entityId ||
          null,
        outputData: aggregatedOutput,
        error: lastError ?? null,
        metadata: hasAsyncSteps
          ? {
              mode: "async",
              message: "Steps are running in background via RabbitMQ",
            }
          : { mode: "sync" },
      };
    } catch (error) {
      this.logger.error("Workflow execution failed", {
        workflowInstanceId: workflowInstance.id,
        error: error.message,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: "WORKFLOW_EXECUTION_ERROR",
          message: error.message,
        },
      };
    }
  }
  private areDependenciesSatisfied(
    step: any,
    completedSteps: Map<string, any>,
    failedSteps: Set<string>,
    workflowInstance: any,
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
        this.logger.warn(
          "Dependency missing dependsOnStep.stepCode - skipping",
          {
            stepCode: step.stepCode,
            dependencyId: dependency.id,
          },
        );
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
        this.logger.warn("Dependency not yet completed", {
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

    this.logger.debug("Grouped steps into batches", {
      totalBatches: batches.length,
      batches: batches.map((b, i) => ({
        batchIndex: i,
        isParallel: b.length > 1 || (b[0]?.isParallel ?? false),
        steps: b.map((s) => s.stepCode),
      })),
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
    executionContext: Record<string, any>,
  ) {
    try {
      this.logger.log("🚀 Queueing parallel steps", {
        stepCodes: steps.map((s) => s.stepCode),
      });

      // ✅ Skip logic
      const validSteps = (
        await Promise.all(
          steps.map(async (step) => {
            const skipCheck = await this.shouldSkipStep(
              step,
              currentStepInput,
              executionContext,
            );
            if (skipCheck.skip) {
              this.logger.warn(
                `Skipping ${step.stepCode} - ${skipCheck.reason}`,
              );

              const existingInstance =
                await this.prisma.workflowStepInstance.findFirst({
                  where: {
                    workflowInstanceId: workflowInstanceId,
                    workflowStepId: step.id,
                    isDeleted: false,
                  },
                });
              if (existingInstance) {
                await this.prisma.workflowStepInstance.update({
                  where: { id: existingInstance.id },
                  data: {
                    stepStatus: "skipped",
                    completedAt: new Date(),
                    errorMessage: skipCheck.reason,
                  },
                });
              }

              return null;
            }
            return step;
          }),
        )
      ).filter(Boolean);

      // ✅ Create step instances
      const stepInstances = await Promise.all(
        validSteps.map(async (step) => {
          const instance = await this.createStepInstance(
            workflowInstanceId,
            step.id,
          );
          return { step, instance };
        }),
      );

      // ✅ Dependency check
      const dependencyChecks = await Promise.all(
        stepInstances.map(async ({ step, instance }) => {
          const dependencyResult =
            await this.dependencyEvaluator.evaluateStepDependencies(
              step,
              workflowInstanceId,
              executionContext,
            );
          return { step, instance, dependencyResult };
        }),
      );

      const messagesToPublish: any[] = [];
      const failedSteps: any[] = [];

      for (const { step, instance, dependencyResult } of dependencyChecks) {
        if (!dependencyResult.canExecute) {
          if (!step.isOptional) {
            failedSteps.push({
              stepCode: step.stepCode,
              error: dependencyResult.reason,
            });
          }

          await this.updateStepInstance(
            instance.id,
            {
              success: step.isOptional,
              outputData: null,
              metadata: { skipped: true },
            },
            step.config,
            step.stepCode,
          );

          continue;
        }

        // ✅ CRITICAL FIX: include stepType
        messagesToPublish.push({
          workflowInstanceId,
          stepId: step.id,
          stepInstanceId: instance.id,
          stepCode: step.stepCode,
          stepType: step.stepType?.code, // 🔥 FIXED
          input: currentStepInput,
          executionContext,
          config: step.config,
          isOptional: step.isOptional || false,
        });
      }

      if (failedSteps.length > 0) {
        return {
          success: false,
          error: {
            code: "PARALLEL_DEPENDENCY_FAILED",
            failures: failedSteps,
          },
        };
      }

      // ✅ Publish to RabbitMQ
      if (messagesToPublish.length > 0) {
        await this.workflowPublisher.publishBatchSteps(messagesToPublish);
      }

      return {
        success: true,
        outputs: {},
        metadata: {
          mode: "async",
          queuedSteps: messagesToPublish.length,
          totalSteps: steps.length,
          stepCodes: messagesToPublish.map((m) => m.stepCode),
        },
      };
    } catch (error) {
      this.logger.error("Parallel execution failed", error);

      return {
        success: false,
        error: {
          code: "QUEUE_ERROR",
          message: error.message,
        },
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
    executionContext: Record<string, any>,
  ): Promise<{
    success: boolean;
    outputData: any;
    error?: any;
    skipped?: boolean;
  }> {
    this.logger.debug("Executing step", {
      stepCode: step.stepCode,
      stepOrder: step.stepOrder,
    });
    const skipCheck = await this.shouldSkipStep(
      step,
      currentStepInput,
      executionContext,
    );
    if (skipCheck.skip) {
      this.logger.log(`Skipping step ${step.stepCode} - ${skipCheck.reason}`, {
        stepCode: step.stepCode,
        stepType: step.stepType?.code,
      });

      const existingInstance = await this.prisma.workflowStepInstance.findFirst(
        {
          where: {
            workflowInstanceId: workflowInstanceId,
            workflowStepId: step.id,
            isDeleted: false,
          },
        },
      );
      if (existingInstance) {
        await this.prisma.workflowStepInstance.update({
          where: { id: existingInstance.id },
          data: {
            stepStatus: "skipped",
            completedAt: new Date(),
            errorMessage: skipCheck.reason,
          },
        });
      }

      return { success: true, outputData: null, skipped: true };
    }

    // Check dependencies before creating instance
    const dependencyResult =
      await this.dependencyEvaluator.evaluateStepDependencies(
        step,
        workflowInstanceId,
        executionContext,
      );

    if (!dependencyResult.canExecute) {
      this.logger.warn("Step dependencies not satisfied", {
        stepCode: step.stepCode,
        reason: dependencyResult.reason,
        failedDependencies: dependencyResult.failedDependencies,
      });

      const existingInstance = await this.prisma.workflowStepInstance.findFirst(
        {
          where: {
            workflowInstanceId: workflowInstanceId,
            workflowStepId: step.id,
            isDeleted: false,
          },
        },
      );
      if (existingInstance) {
        await this.prisma.workflowStepInstance.update({
          where: { id: existingInstance.id },
          data: {
            stepStatus: step.isOptional ? "skipped" : "failed",
            completedAt: new Date(),
            errorMessage: dependencyResult.reason,
          },
        });
      }

      if (!step.isOptional) {
        return {
          success: false,
          outputData: null,
          error: {
            code: "DEPENDENCIES_NOT_MET",
            message:
              dependencyResult.reason ||
              `Dependencies not met for step: ${step.stepCode}`,
            details: dependencyResult.failedDependencies,
          },
        };
      }

      // Optional step with unmet dependencies - skip it
      this.logger.debug("Skipping optional step with unmet dependencies", {
        stepCode: step.stepCode,
      });

      return {
        success: true,
        outputData: null,
        skipped: true,
      };
    }

    // Create step instance now that dependencies are satisfied
    const stepInstance = await this.createStepInstance(
      workflowInstanceId,
      step.id,
    );

    this.logger.debug("Step instance created", {
      stepCode: step.stepCode,
      stepInstanceId: stepInstance.id,
    });

    // Execute step only if not already completed/skipped
    if (
      stepInstance.stepStatus === "completed" ||
      stepInstance.stepStatus === "skipped"
    ) {
      this.logger.debug("Skipping already finished step", {
        stepCode: step.stepCode,
        status: stepInstance.stepStatus,
      });
      return {
        success: true,
        outputData: stepInstance.outputData,
        skipped: true,
      };
    }

    const stepResult: any = await this.stepExecutor.executeStep(
      stepInstance,
      step,
      currentStepInput,
      executionContext,
    );

    // Update with result
    await this.updateStepInstance(
      stepInstance.id,
      stepResult,
      step.config,
      step.stepCode,
    );

    this.logger.debug("Step completed", {
      stepCode: step.stepCode,
      success: stepResult.success,
      hasOutput: !!stepResult.outputData,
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
    workflowStepId: string,
  ) {
    try {
      const existing = await this.prisma.workflowStepInstance.findFirst({
        where: { workflowInstanceId, workflowStepId },
      });

      if (existing) {
        // Only reset if it's NOT completed or skipped
        if (
          existing.stepStatus === "completed" ||
          existing.stepStatus === "skipped"
        ) {
          return existing;
        }

        return await this.prisma.workflowStepInstance.update({
          where: { id: existing.id },
          data: {
            stepStatus: "pending",
            retryCount: 0,
            startedAt: new Date(),
          },
        });
      }

      const wf = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstanceId },
        select: { createdBy: true },
      });

      return await this.prisma.workflowStepInstance.create({
        data: {
          workflowInstanceId,
          workflowStepId,
          stepStatus: "pending",
          retryCount: 0,
          startedAt: new Date(),
          createdBy: wf?.createdBy || "system",
        },
      });
    } catch (error) {
      this.logger.error("Failed to create/update step instance", {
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
  private async updateStepInstance(
    stepInstanceId: string,
    result: any,
    stepConfig?: any,
    stepCode?: string,
  ) {
    try {
      const isSuccess =
        result.success === true &&
        (result?.metadata?.statusCode == null ||
          result?.metadata?.statusCode < 500);
      console.log("result.outputData", result.outputData);

      const instanceKey = this.extractInstanceKey(
        result.outputData,
        stepConfig,
        stepCode,
      );
      console.log("instanceKeyinstanceKeyinstanceKey", instanceKey);

      if (instanceKey) {
        this.attachInstanceKeyToOutput(
          result.outputData,
          instanceKey,
          stepConfig,
        );
      }

      const transformedRequest = result.metadata?.transformedRequest;

      const updated = await this.prisma.workflowStepInstance.update({
        where: { id: stepInstanceId },
        data: {
          stepStatus: isSuccess ? "completed" : "failed",
          outputData: result.outputData ?? undefined,
          inputData: transformedRequest ?? undefined,
          instanceKey: instanceKey != null ? String(instanceKey) : undefined,
          errorMessage: !isSuccess
            ? (result?.error?.message ?? result?.outputData?.message ?? null)
            : null,
          completedAt: new Date(),
        },
        select: {
          workflowInstanceId: true,
          workflowStepId: true, // ← ADD THIS
        },
      });

      if (instanceKey && updated?.workflowInstanceId) {
        await this.prisma.workflowInstance
          .update({
            where: { id: updated.workflowInstanceId },
            data: { instanceKey: String(instanceKey) },
          })
          .catch((err) =>
            this.logger.warn(
              `Failed to update workflowInstance instanceKey: ${err.message}`,
            ),
          );
      }

      // ← ADD THIS: cascade failure to dependent pending steps
      if (!isSuccess) {
        await this.cascadeFailureToDependentSteps(
          updated.workflowInstanceId,
          updated.workflowStepId,
        );
      }

      await this.workflowCompletionService
        .checkAndUpdateWorkflowCompletion(updated.workflowInstanceId)
        .catch((err) =>
          this.logger.error("Completion check failed", err.message),
        );
    } catch (error) {
      this.logger.error("Failed to update step instance", {
        stepInstanceId,
        error: error.message,
      });
    }
  }

  private async cascadeFailureToDependentSteps(
    workflowInstanceId: string,
    failedStepId: string,
    createdBy?: string,
  ): Promise<void> {
    try {
      let userId = createdBy;
      if (!userId) {
        const wf = await this.prisma.workflowInstance.findUnique({
          where: { id: workflowInstanceId },
          select: { createdBy: true },
        });
        userId = wf?.createdBy || "system";
      }

      // Find all step definitions that depend on the failed step
      const dependentStepDefs =
        await this.prisma.workflowStepDependency.findMany({
          where: {
            dependsOnStepId: failedStepId,
            isActive: true,
            isDeleted: false,
          },
          select: {
            stepId: true,
            dependencyType: {
              select: { keyName: true },
            },
          },
        });

      if (!dependentStepDefs.length) return;

      for (const dep of dependentStepDefs) {
        // Optional deps never block — skip cascading
        const depType = dep.dependencyType?.keyName?.toLowerCase();
        if (depType === "optional") continue;

        // Find the pending instance of this dependent step in this workflow
        let dependentInstance =
          await this.prisma.workflowStepInstance.findFirst({
            where: {
              workflowInstanceId,
              workflowStepId: dep.stepId,
              isDeleted: false,
            },
            select: {
              id: true,
              workflowStepId: true,
              stepStatus: true,
            },
          });

        if (dependentInstance) {
          // If it exists but is already completed/failed/skipped, don't touch it
          if (dependentInstance.stepStatus !== "pending") continue;

          this.logger.warn("Cascading failure to existing dependent step", {
            workflowInstanceId,
            failedStepId,
            dependentStepId: dep.stepId,
            dependencyType: depType,
          });

          await this.prisma.workflowStepInstance.update({
            where: { id: dependentInstance.id },
            data: {
              stepStatus: "failed",
              errorMessage: `Skipped - dependency step failed`,
              completedAt: new Date(),
            },
          });
        } else {
          // Create the step instance since it doesn't exist yet
          this.logger.warn("Cascading failure to new dependent step", {
            workflowInstanceId,
            failedStepId,
            dependentStepId: dep.stepId,
            dependencyType: depType,
          });

          dependentInstance = await this.prisma.workflowStepInstance.create({
            data: {
              workflowInstanceId,
              workflowStepId: dep.stepId,
              stepStatus: "failed",
              errorMessage: `Skipped - dependency step failed`,
              startedAt: new Date(),
              completedAt: new Date(),
              createdBy: userId,
            },
            select: {
              id: true,
              workflowStepId: true,
              stepStatus: true,
            },
          });
        }

        // Recurse: this step also may have its own dependents
        await this.cascadeFailureToDependentSteps(
          workflowInstanceId,
          dependentInstance.workflowStepId,
          userId,
        );
      }
    } catch (error) {
      this.logger.error("Failed to cascade step failure", {
        workflowInstanceId,
        failedStepId,
        error: error.message,
      });
    }
  }
  //  private extractInstanceKey(outputData: any, config?: any): string | null {
  //   if (!outputData) return null;

  //   // 1. Check if a custom path is defined in configuration
  //   const configObj = typeof config === "string" ? JSON.parse(config) : config;
  //   const customPath = configObj?.instanceKeyPath;

  //   if (customPath) {
  //     const parts = customPath.split(".");
  //     let current = outputData;
  //     for (const part of parts) {
  //       if (current == null) break;
  //       current = current[part];
  //     }
  //     if (current) return String(current);
  //   }

  //   // 2. Fallback to default common keys
  //   return (
  //     outputData?.quoteResponse?.quoteId ||
  //     outputData?.quoteNumber ||
  //     outputData?.proposalNumber ||
  //     outputData?.policyNumber ||
  //     outputData?.paymentId ||
  //     outputData?.orderId ||
  //     outputData?.insurerQuoteId ||
  //     outputData?.proposalId ||
  //     outputData?.insurerProposalId ||
  //     outputData?.transactionId ||
  //     null
  //   );
  // }
  public getInstanceKey(
    outputData: any,
    config?: any,
    stepCode?: string,
  ): string | null {
    return this.extractInstanceKey(outputData, config, stepCode);
  }

  private extractInstanceKey(
    outputData: any,
    config?: any,
    stepCode?: string,
  ): string | null {
    if (!outputData) return null;

    const configObj = typeof config === "string" ? JSON.parse(config) : config;
    const customPath = configObj?.instanceKeyPath;

    if (customPath) {
      const parts = customPath.split(".");
      let current = outputData;
      for (const part of parts) {
        if (current == null) break;
        current = current[part];
      }
      if (current) return String(current);
    }

    const code = String(stepCode || "").toUpperCase();

    // 1. If step is a POLICY / DOCUMENT step, prioritize policy keys
    if (
      code.includes("POLICY") ||
      code.includes("DOCUMENT") ||
      code.includes("DOWNLOAD") ||
      code.includes("VERIFY")
    ) {
      const policyKey =
        (outputData?.policyNo && String(outputData.policyNo).trim()) ||
        (outputData?.policyNumber && String(outputData.policyNumber).trim()) ||
        (outputData?.policyId && String(outputData.policyId).trim()) ||
        (outputData?.policyResponse?.policyNo &&
          String(outputData.policyResponse.policyNo).trim()) ||
        (outputData?.policyResponse?.policyNumber &&
          String(outputData.policyResponse.policyNumber).trim()) ||
        (outputData?.policyResponse?.policyId &&
          String(outputData.policyResponse.policyId).trim()) ||
        (outputData?.documentId && String(outputData.documentId).trim());
      if (policyKey) return String(policyKey);

      // If outputData already carries an instanceKey that is a policy key (not payment/quote/proposal)
      if (
        outputData?.instanceKey &&
        !String(outputData.instanceKey).startsWith("PY") &&
        !String(outputData.instanceKey).startsWith("Q") &&
        !String(outputData.instanceKey).startsWith("PR")
      ) {
        return String(outputData.instanceKey);
      }

      // DO NOT fall through to payment or quote keys for a policy/document step!
      return null;
    }

    // 2. If step is a PAYMENT step, prioritize payment keys
    if (
      code.includes("PAYMENT") ||
      code.includes("PYMT") ||
      code.includes("PAY") ||
      code.includes("ORDER") ||
      code.includes("WEBHOOK")
    ) {
      const paymentKey =
        outputData?.paymentId ||
        outputData?.payment_id ||
        outputData?.orderId ||
        outputData?.transactionId ||
        outputData?.paymentResponse?.paymentId ||
        outputData?.paymentResponse?.orderId ||
        outputData?.webhookPayload?.orderId ||
        outputData?.webhookPayload?.transactionId;
      if (paymentKey != null) return String(paymentKey);
    }

    // 3. If step is a PROPOSAL step, prioritize proposal keys (NEVER quoteNumber!)
    if (code.includes("PROPOSAL")) {
      const proposalKey =
        outputData?.proposalId ||
        outputData?.proposalNumber ||
        outputData?.proposalNo ||
        outputData?.insurerProposalId ||
        outputData?.proposalResponse?.proposalNumber ||
        outputData?.proposalResponse?.proposalNo ||
        outputData?.proposalResponse?.proposalId ||
        outputData?.collResponse?.proposalNumber;
      if (proposalKey != null) return String(proposalKey);
    }

    // 4. If step is a QUOTE step, prioritize quote keys
    if (code.includes("QUOTE")) {
      const quoteKey =
        outputData?.quoteNumber ||
        outputData?.quoteId ||
        outputData?.quote_Id ||
        outputData?.insurerQuoteId ||
        outputData?.quoteResponse?.quoteId ||
        outputData?.quoteResponse?.quoteNumber;
      if (quoteKey != null) return String(quoteKey);
    }

    // 5. Fallback hierarchy: Most specific first (Policy -> Payment -> Proposal -> Quote)
    const fallbackKey =
      // Policy
      (outputData?.policyNo && String(outputData.policyNo).trim()) ||
      (outputData?.policyNumber && String(outputData.policyNumber).trim()) ||
      (outputData?.policyId && String(outputData.policyId).trim()) ||
      (outputData?.policyResponse?.policyNo &&
        String(outputData.policyResponse.policyNo).trim()) ||
      (outputData?.policyResponse?.policyNumber &&
        String(outputData.policyResponse.policyNumber).trim()) ||
      // Payment
      (outputData?.paymentId && String(outputData.paymentId).trim()) ||
      (outputData?.payment_id && String(outputData.payment_id).trim()) ||
      (outputData?.orderId && String(outputData.orderId).trim()) ||
      (outputData?.transactionId && String(outputData.transactionId).trim()) ||
      (outputData?.paymentResponse?.paymentId &&
        String(outputData.paymentResponse.paymentId).trim()) ||
      (outputData?.paymentResponse?.orderId &&
        String(outputData.paymentResponse.orderId).trim()) ||
      // Proposal
      (outputData?.proposalId && String(outputData.proposalId).trim()) ||
      (outputData?.proposalNumber &&
        String(outputData.proposalNumber).trim()) ||
      (outputData?.proposalNo && String(outputData.proposalNo).trim()) ||
      (outputData?.insurerProposalId &&
        String(outputData.insurerProposalId).trim()) ||
      (outputData?.proposalResponse?.proposalNumber &&
        String(outputData.proposalResponse.proposalNumber).trim()) ||
      (outputData?.proposalResponse?.proposalNo &&
        String(outputData.proposalResponse.proposalNo).trim()) ||
      (outputData?.proposalResponse?.proposalId &&
        String(outputData.proposalResponse.proposalId).trim()) ||
      (outputData?.collResponse?.proposalNumber &&
        String(outputData.collResponse.proposalNumber).trim()) ||
      // Quote (LAST!)
      (outputData?.quoteNumber && String(outputData.quoteNumber).trim()) ||
      (outputData?.quoteId && String(outputData.quoteId).trim()) ||
      (outputData?.quote_Id && String(outputData.quote_Id).trim()) ||
      (outputData?.insurerQuoteId &&
        String(outputData.insurerQuoteId).trim()) ||
      (outputData?.quoteResponse?.quoteId &&
        String(outputData.quoteResponse.quoteId).trim()) ||
      (outputData?.documentId && String(outputData.documentId).trim()) ||
      null;

    return fallbackKey != null ? String(fallbackKey) : null;
  }

  private attachInstanceKeyToOutput(
    outputData: any,
    instanceKey: string,
    config?: any,
  ): void {
    if (!outputData || typeof outputData !== "object" || !instanceKey) return;

    outputData.instanceKey = instanceKey;

    const configObj = typeof config === "string" ? JSON.parse(config) : config;
    const customPath = configObj?.instanceKeyPath;

    if (
      customPath &&
      typeof customPath === "string" &&
      customPath.includes(".")
    ) {
      const parts = customPath.split(".");
      parts.pop();
      let current = outputData;
      for (const part of parts) {
        if (current == null || typeof current !== "object") break;
        current = current[part];
      }
      if (current && typeof current === "object") {
        current.instanceKey = instanceKey;
      }
    }
  }
}
