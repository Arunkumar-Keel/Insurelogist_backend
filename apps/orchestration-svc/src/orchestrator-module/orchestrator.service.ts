import { Injectable, Logger, Optional } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { WorkflowExecutorService } from "./WorkflowExecutor.service";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { HttpClientService } from "../handlers/api-call-handler/http-client.service";
import { WorkflowJourneyService } from "../workflow-journey/workflow-journey.service";
import { UpdateDomainRecordHandler } from "../handlers/update-domain-record-handler/update-domain-record-handler.service";
import { v4 as uuidv4 } from "uuid";

@Injectable()
export class WorkflowOrchestratorService {
  private readonly logger = new Logger(WorkflowOrchestratorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly workflowExecutor: WorkflowExecutorService,
    private readonly httpClient: HttpClientService,
    private readonly workflowJourneyService: WorkflowJourneyService,
    @Optional() private readonly updateDomainRecordHandler?: UpdateDomainRecordHandler,
  ) { }

  /**
   * Main entry point - Create and execute workflow orchestration
   */
  async createExecuteWorkFlow(request: any): Promise<any> {
    // console.log('request same to me ', request);

    try {
      this.logger.log("Starting workflow orchestration", {
        workflowCode: request.workflowCode,
        insurerId: request.insurerId,
        entityTypeId: request.entityTypeId,
        entityId: request.entityId,
      });

      // Validate required fields
      if (!request.workflowCode) {
        throw ResponseFactory.validationError(
          [
            {
              code: "WORKFLOW_CODE_REQUIRED",
              message: "Workflow code is required",
            },
          ],
          "Invalid workflow request",
        );
      }

      // Validate entity type if provided
      if (
        request.entityTypeId &&
        !["quote", "proposal", "claim", "policy", "customer", "order"].includes(
          request.entityTypeId,
        )
      ) {
        throw ResponseFactory.validationError(
          [
            {
              code: "INVALID_ENTITY_TYPE",
              message:
                "Entity type must be one of: quote, proposal, claim, policy, customer, order",
            },
          ],
          "Invalid entity type",
        );
      }

      let insurerRegistryId: string | null = null;

      if (request.insurerId) {
        try {
          const insurerRegistry = await this.grpcValidator.verify(
            "api_engine",
            "GetIRegistryByInsurerId",
            { gInsurerId: request.insurerId },
            "insurer registry",
            { returnData: true },
          );

          // Check if registry exists and has valid id
          if (!insurerRegistry || !insurerRegistry?.insurerRegistry?.id) {
            this.logger.warn("Insurer registry not found", {
              insurerId: request.insurerId,
            });
            return ResponseFactory.notFound(
              `Insurer registry not found for insurer ID: ${request.insurerId}`,
            );
          }

          insurerRegistryId = insurerRegistry?.insurerRegistry?.id || null;

          request.insurerRegistryId = insurerRegistryId;

          this.logger.debug("Insurer registry resolved", {
            insurerId: request.insurerId,
            insurerRegistryId,
          });
        } catch (error) {
          this.logger.error("Failed to fetch insurer registry", {
            insurerId: request.insurerId,
            error: error.message,
          });
          throw error;
        }
      } else {
        this.logger.debug(
          "No insurer ID provided, using default workflow definition",
        );
      }

      // Step 1: Load workflow definition from database (with insurer specific merge if applicable)
      const workflowDefinition = await this.loadWorkflowDefinition(
        request.workflowCode,
        request.insurerRegistryId,
      );

      // console.log('workflowDefinitionworkflowDefinition', workflowDefinition);

      this.logger.debug("Workflow definition loaded", {
        workflowId: workflowDefinition.id,
        stepCount: workflowDefinition.steps?.length || 0,
        hasInsurerOverride: !!request.insurerRegistryId,
      });

      // Filter steps applicable to this insurer
      const applicableSteps = (workflowDefinition.steps || []).filter(
        (step: any) => {
          if (!step.iRegistryId) return true;
          return step.iRegistryId === request.insurerRegistryId;
        },
      );

      // If no steps exist for this insurer in a callback workflow, acknowledge without error
      if (!applicableSteps.length && request.workflowCode?.includes("CALLBACK")) {
        this.logger.log(
          `No callback steps configured for workflow: ${request.workflowCode} and insurer: ${request.insurerId || "generic"}. Acknowledging callback without execution.`,
        );
        return ResponseFactory.success(
          {
            workflowInstanceId: null,
            entityId: request.entityId || "N/A",
            entityTypeId: request.entityTypeId || null,
            instanceKey: null,
            nextWorkflowCode: null,
            status: "completed",
            mode: "sync",
            success: true,
            outputData: null,
            error: null,
          },
          "Callback acknowledged - no steps to execute",
        );
      }

      // Extract entityId from workFlowInPut if missing at top level
      if (!request.entityId && request.workFlowInPut?.entityId) {
        request.entityId = request.workFlowInPut.entityId;
      }

      // Prevent moving to KYC if previous quote failed or returned business errors
      const isKycFlow =
        (request.workflowCode || "").toUpperCase().includes("KYC") &&
        !(request.workflowCode || "").toUpperCase().includes("CALLBACK");
      if (isKycFlow) {
        const lookupEntityId =
          request.entityId ||
          request.workFlowInPut?.entityId ||
          request.workFlowInPut?.journeyId;

        if (lookupEntityId) {
          const prevQuote = await this.prisma.workflowInstance.findFirst({
            where: {
              entityId: lookupEntityId,
              workflowDefinition: {
                code: { contains: "QUOTE" },
              },
              isDeleted: false,
            },
            orderBy: { createdAt: "desc" },
            include: {
              stepInstances: {
                where: { isDeleted: false },
                include: {
                  step: {
                    include: {
                      stepType: true,
                    },
                  },
                },
              },
            },
          });

          if (prevQuote) {
            if (prevQuote.workflowStatus === "failed") {
              const reason =
                prevQuote.errorMessage || "Previous quote generation failed";
              return ResponseFactory.badRequest(
                `Cannot proceed to KYC: Quote generation failed (${reason}). Please check selected covers and re-quote.`,
              );
            }

            const quoteSteps = prevQuote.stepInstances.filter(
              (si) => si.step?.stepType?.code === "API_CALL",
            );
            for (const qs of quoteSteps) {
              const out = (qs.outputData || {}) as any;
              const err =
                qs.errorMessage ||
                out?.ErrorMessage ||
                out?.ErrorText ||
                out?.errorMessage;
              const isErr =
                typeof err === "string" &&
                err.trim() !== "" &&
                err.trim().toLowerCase() !== "null" &&
                err.trim().toLowerCase() !== "undefined" &&
                err.trim().toLowerCase() !== "success" &&
                err.trim().toLowerCase() !== "false";

              if (isErr) {
                const stepInsurerId = out?.insurerId || out?.gInsurerId;
                if (
                  !request.insurerRegistryId ||
                  !stepInsurerId ||
                  stepInsurerId === request.insurerRegistryId ||
                  quoteSteps.length === 1
                ) {
                  return ResponseFactory.badRequest(
                    `Cannot proceed to KYC: Quote has error: "${err}". Please unselect unsupported covers and re-quote.`,
                  );
                }
              }
            }
          }
        }
      }

      // 1. Handle entityId generation for Quote workflows
      if (request.workflowCode?.includes("QUOTE") && !request.entityId) {
        request.entityId = uuidv4();
        this.logger.debug("Generated new entityId for Quote workflow", {
          entityId: request.entityId,
        });
      }

      // 2. Resolve entityTypeId dynamically if missing or if it's a generic string
      if (
        !request.entityTypeId ||
        ["quote", "proposal", "claim", "policy", "customer", "order"].includes(
          request.entityTypeId,
        )
      ) {
        let entityTypeCode: string | null = null;
        if (request.workflowCode) {
          entityTypeCode = this.resolveEntityTypeCode(request.workflowCode);
        }

        // Fallbacks for callback generic strings — detect motor vs health from workflowCode
        if (!entityTypeCode) {
          const wfCode = (request.workflowCode || "").toUpperCase();
          // workFlowInPut may arrive as a JSON string (e.g. from gRPC), so parse it safely
          const parsedInput =
            typeof request.workFlowInPut === "string"
              ? (() => {
                try {
                  return JSON.parse(request.workFlowInPut);
                } catch {
                  return {};
                }
              })()
              : request.workFlowInPut || {};

          const insurerCode = (parsedInput.insurerCode || "").toUpperCase();
          const isMotorContext =
            wfCode.includes("MOTOR") ||
            wfCode.includes("MTOR") ||
            ((wfCode.startsWith("PAYMENT_CALLBACK") ||
              wfCode.startsWith("KYC_CALLBACK")) &&
              insurerCode !== "GHI");

          if (request.entityTypeId === "order")
            entityTypeCode = isMotorContext
              ? "MOTOR_PAYMENT"
              : "HEALTH_PAYMENT";
          if (request.entityTypeId === "proposal")
            entityTypeCode = isMotorContext
              ? "MOTOR_SAVE_PROPOSAL"
              : "HEALTH_SAVE_PROPOSAL";
          if (request.entityTypeId === "customer")
            entityTypeCode = isMotorContext
              ? "MOTOR_SAVE_PROPOSAL"
              : "HEALTH_SAVE_PROPOSAL";
        }

        if (entityTypeCode) {
          const entityType = await this.prisma.entityType.findFirst({
            where: { code: entityTypeCode, isActive: true, isDeleted: false },
          });

          if (entityType) {
            request.entityTypeId = entityType.id;
            this.logger.debug("Resolved dynamic entity type", {
              typeCode: entityTypeCode,
              entityTypeId: entityType.id,
            });
          } else {
            this.logger.warn("Dynamic entity type code not found in database", {
              typeCode: entityTypeCode,
            });
            // CRITICAL FIX: If we didn't find the UUID, we must clear the string (e.g. "order")
            // so Prisma doesn't try to insert a raw string into a UUID foreign key column.
            request.entityTypeId = undefined;
          }
        } else {
          // If we couldn't even resolve a code, we must also clear it if it's a generic string
          if (
            request.entityTypeId &&
            ["order", "proposal", "customer", "quote", "policy"].includes(
              request.entityTypeId,
            )
          ) {
            request.entityTypeId = undefined;
          }
        }
      }
      // console.log('insurerRegistryIdinsurerRegistryId', request.insurerRegistryId);

      // Step 2: Create workflow instance
      const workflowInstance = await this.createWorkflowInstance(
        workflowDefinition.id,
        request.insurerRegistryId,
        {
          ...(request.insurerId ? { insurerId: request.insurerId } : {}),
          ...request.workFlowInPut,
        },
        request.metadata,
        request.entityTypeId,
        request.entityId,
        workflowDefinition.code,
      );
      // console.log('workflowInstance in executor svc', workflowInstance);

      this.logger.log("Workflow instance created", {
        workflowInstanceId: workflowInstance.id,
      });

      // Check if workflow has any parallel steps for this insurer config
      const filteredStepsForCheck = applicableSteps;
      const hasParallelSteps = filteredStepsForCheck.some(
        (step: any) => step.isParallel,
      );

      if (hasParallelSteps) {
        // Step 3: Run execution in background
        await this.updateWorkflowInstance(workflowInstance.id, "processing", {
          error: null,
        });

        this.logger.log(
          "Executing workflow in background (contains parallel steps)",
          {
            workflowInstanceId: workflowInstance.id,
          },
        );

        this.workflowExecutor
          .executeWorkflow(
            workflowInstance,
            workflowDefinition,
            workflowInstance.contextData,
          )
          .then(async (executionResult: any) => {
            if (executionResult?.metadata?.mode !== "async") {
              const isPaused = executionResult?.metadata?.paused;
              await this.updateWorkflowInstance(
                workflowInstance.id,
                isPaused
                  ? "paused"
                  : executionResult.success
                    ? "completed"
                    : "failed",
                executionResult,
              );

              if (this.updateDomainRecordHandler && executionResult?.success) {
                await this.updateDomainRecordHandler.savePaymentFromWorkflow(
                  workflowInstance,
                  request,
                  executionResult.outputData,
                ).catch((err) => {
                  this.logger.warn(`Failed to auto-save payment transaction from background workflow: ${err.message}`);
                });
              }
            }
          })
          .catch((err) => {
            this.logger.error(
              `Background workflow execution failed for instance ${workflowInstance.id}: ${err.message}`,
              err.stack,
            );
          });

        const nextWorkflowCode = await this.resolveNextWorkflowCode(
          request.workflowCode,
          request.workFlowInPut,
          request.insurerId,
        );

        return ResponseFactory.success(
          {
            workflowInstanceId: workflowInstance.id,
            entityId: workflowInstance.entityId,
            entityTypeId: workflowInstance.entityTypeId,
            instanceKey: workflowInstance.instanceKey,
            nextWorkflowCode,
            status: "processing",
            mode: "async",
            message: "Workflow running in background",
            queuedSteps: filteredStepsForCheck.length,
            totalSteps: filteredStepsForCheck.length,
            stepCodes: filteredStepsForCheck.map((s: any) => s.stepCode),
            pollUrl: `/orchestration/workflows/${workflowInstance.id}/completion`,
            outputData: {},
          },
          "Workflow execution initiated - poll for completion status",
          201,
        );
      }

      // Step 3: Execute workflow synchronously
      const executionResult: any = await this.workflowExecutor.executeWorkflow(
        workflowInstance,
        workflowDefinition,
        workflowInstance.contextData,
      );

      // console.log('executionResultexecutionResult', executionResult);

      const nextWorkflowCode = executionResult.success
        ? await this.resolveNextWorkflowCode(
            request.workflowCode,
            request.workFlowInPut,
            request.insurerId,
          )
        : null;

      const hasAsyncSteps = executionResult.metadata?.mode === "async";

      if (hasAsyncSteps) {
        await this.updateWorkflowInstance(
          workflowInstance.id,
          "processing",
          executionResult,
        );

        this.logger.log("Workflow moved to async processing mode", {
          workflowInstanceId: workflowInstance.id,
        });

        return ResponseFactory.success(
          {
            workflowInstanceId: workflowInstance.id,
            entityId: workflowInstance.entityId,
            entityTypeId: workflowInstance.entityTypeId,
            instanceKey:
              executionResult.instanceKey || workflowInstance.instanceKey,
            nextWorkflowCode,
            status: "processing",
            mode: "async",
            message:
              executionResult.metadata.message ||
              "Workflow running in background",
            queuedSteps: executionResult.metadata.queuedSteps || 0,
            totalSteps: executionResult.metadata.totalSteps || 0,
            stepCodes: executionResult.metadata.stepCodes || [],
            pollUrl: `/orchestration/workflows/${workflowInstance.id}/completion`,
            outputData: executionResult.outputData || {},
          },
          "Workflow execution initiated - poll for completion status",
          201,
        );
      }

      // Step 4: Handle Paused status
      if (executionResult.metadata?.paused) {
        await this.updateWorkflowInstance(
          workflowInstance.id,
          "paused",
          executionResult,
        );

        this.logger.log("Workflow paused for user input", {
          workflowInstanceId: workflowInstance.id,
          pausedStep: executionResult.metadata.pausedStep,
        });

        return ResponseFactory.success(
          {
            workflowInstanceId: workflowInstance.id,
            entityId: workflowInstance.entityId,
            entityTypeId: workflowInstance.entityTypeId,
            instanceKey:
              executionResult.instanceKey || workflowInstance.instanceKey,
            nextWorkflowCode,
            status: "paused",
            mode: "sync",
            pausedStep: executionResult.metadata.pausedStep,
            outputData: executionResult.outputData,
          },
          "Workflow paused - waiting for user input",
          200,
        );
      }

      // Step 5: Update workflow instance with final status
      await this.updateWorkflowInstance(
        workflowInstance.id,
        "completed",
        executionResult,
      );

      // Auto-save payment transaction if payment info is present in execution output
      if (this.updateDomainRecordHandler && executionResult?.success) {
        await this.updateDomainRecordHandler.savePaymentFromWorkflow(
          workflowInstance,
          request,
          executionResult.outputData,
        ).catch((err) => {
          this.logger.warn(`Failed to auto-save payment transaction: ${err.message}`);
        });
      }

      // Fetch latest workflow instance to retrieve any newly generated instanceKey and entityId
      const latestInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstance.id },
        select: { instanceKey: true, entityId: true },
      });

      this.logger.log("Workflow orchestration completed", {
        workflowInstanceId: workflowInstance.id,
        success: executionResult.success,
      });

      return ResponseFactory.success(
        {
          workflowInstanceId: workflowInstance.id,
          entityId:
            latestInstance?.entityId ||
            workflowInstance.entityId ||
            executionResult?.entityId ||
            (request.workFlowInPut as any)?.entityId ||
            null,
          entityTypeId: workflowInstance.entityTypeId,
          instanceKey:
            latestInstance?.instanceKey || workflowInstance.instanceKey,
          nextWorkflowCode,
          status: "completed",
          mode: "sync",
          success: executionResult.success,
          outputData: executionResult.outputData,
          error: executionResult.error,
        },
        "Workflow executed successfully",
      );
    } catch (error) {
      this.logger.error("Workflow orchestration failed", {
        workflowCode: request.workflowCode,
        error: error.message,
        stack: error.stack,
      });

      // Re-throw if already formatted
      if (error.error || error.name === "RpcException") {
        throw error;
      }

      throw ResponseFactory.internalError(
        `Workflow orchestration failed: ${error.message}`,
      );
    }
  }

  /**
   * Retry a failed workflow step
   */
  async retryWorkflowStep(
    workflowInstanceId: string,
    stepCode: string,
    workFlowInPut?: Record<string, any>,
  ): Promise<any> {
    try {
      if (!workflowInstanceId || !stepCode) {
        ResponseFactory.validationError(
          [
            {
              code: "WORKFLOW_INSTANCE_ID_REQUIRED",
              message: "Workflow instance ID is required",
            },
            { code: "STEP_CODE_REQUIRED", message: "Step code is required" },
          ].filter(
            (_, i) =>
              (i === 0 && !workflowInstanceId) || (i === 1 && !stepCode),
          ),
          "Invalid retry request",
        );
      }

      const workflowInstance: any =
        await this.prisma.workflowInstance.findUnique({
          where: { id: workflowInstanceId },
          include: {
            workflowDefinition: {
              include: {
                steps: {
                  where: { stepCode, isActive: true, isDeleted: false },
                  include: { stepType: true },
                },
              },
            },
            stepInstances: {
              where: { step: { stepCode } },
              include: { step: true },
            },
          },
        });

      if (!workflowInstance) {
        ResponseFactory.notFound(
          `Workflow instance not found: ${workflowInstanceId}`,
        );
      }

      const step = workflowInstance.workflowDefinition.steps[0];
      if (!step) {
        ResponseFactory.notFound(`Step not found: ${stepCode}`);
      }

      const stepInstance: any = workflowInstance.stepInstances[0];
      if (!stepInstance) {
        ResponseFactory.notFound(`Step instance not found for: ${stepCode}`);
      }

      if (stepInstance.status.keyName !== "failed") {
        ResponseFactory.conflict(
          `Cannot retry step in status: ${stepInstance.status.keyName}`,
        );
      }

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstance.id },
        data: {
          stepStatus: "pending",
          errorMessage: null,
          retryCount: stepInstance.retryCount + 1,
          inputData: workFlowInPut || stepInstance.inputData,
        },
      });

      const executionContext = {
        workflowInstanceId,
        insurerRegistryId: workflowInstance.iRegistryId,
        retryAttempt: stepInstance.retryCount + 1,
      };

      const stepExecutor = this.workflowExecutor["stepExecutor"];
      const result: any = await stepExecutor.executeStep(
        stepInstance,
        step,
        workFlowInPut || stepInstance.inputData,
        executionContext,
      );

      const statusKeyName = result.success ? "completed" : "failed";
      const status: any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: statusKeyName,
          category: { categoryName: "WorkflowStepStatus" },
        },
      });

      console.log(
        "result.metadata?.transformedRequestresult.metadata?.transformedRequest",
        result.metadata?.transformedRequest,
      );
      console.log(
        "result.metadata?result.metadata?result.metadata?",
        result.metadata,
      );

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstance.id },
        data: {
          stepStatus: status.id,
          outputData: result.outputData,
          inputData: result.metadata?.transformedRequest || undefined,
          errorMessage: result.error?.message,
          completedAt: new Date(),
        },
      });

      this.logger.log("Step retry completed", {
        workflowInstanceId,
        stepCode,
        success: result.success,
        retryCount: stepInstance.retryCount + 1,
      });

      return ResponseFactory.success(
        {
          workflowInstanceId,
          stepCode,
          success: result.success,
          outputData: result.outputData,
          error: result.error,
          retryCount: stepInstance.retryCount + 1,
        },
        result.success ? "Step retry successful" : "Step retry failed",
      );
    } catch (error) {
      this.logger.error("Failed to retry workflow step", {
        workflowInstanceId,
        stepCode,
        error: error.message,
      });

      if (error.name === "RpcException") {
        throw error;
      }

      ResponseFactory.internalError(
        `Failed to retry workflow step: ${error.message}`,
      );
    }
  }

  /**
   * Load workflow definition with insurer-specific override if applicable
   */
  private async loadWorkflowDefinition(
    workflowCode: string,
    insurerRegistryId?: string,
  ): Promise<any> {
    try {
      // Step 1: Load base workflow definition
      const baseWorkflow = await this.loadBaseWorkflowDefinition(workflowCode);
      //  console.log('baseWorkflowbaseWorkflow', baseWorkflow);

      // Step 2: If no insurerRegistryId, return base workflow
      if (!insurerRegistryId) {
        this.logger.debug(
          "Using base workflow definition (no insurer override)",
        );
        return baseWorkflow;
      }

      // Step 3: Load insurer-specific configurations
      const insurerConfigs = await this.loadInsurerWorkflowConfigs(
        baseWorkflow.id,
        insurerRegistryId,
      );
      // Step 4: Merge insurer-specific workflow steps
      const mergedWorkflow = this.mergeInsurerWorkflow(
        baseWorkflow,
        insurerConfigs,
      );

      this.logger.debug("Merged insurer workflow config", {
        workflowCode,
        insurerRegistryId,
        insurerConfigCount: insurerConfigs.length,
      });

      return mergedWorkflow;
    } catch (error) {
      this.logger.error("Failed to load workflow definition", {
        workflowCode,
        insurerRegistryId,
        error: error.message,
      });

      if (error.error) {
        throw error;
      }

      throw ResponseFactory.internalError(
        `Failed to load workflow definition: ${error.message}`,
      );
    }
  }

  /**
   * Load loadBaseWorkflowDefinition include dependencies
   */

  private async loadBaseWorkflowDefinition(workflowCode: string): Promise<any> {
    const workflow = await this.prisma.workflowDictionary.findFirst({
      where: {
        code: workflowCode,
        isActive: true,
        isDeleted: false,
      },
      include: {
        steps: {
          where: { isActive: true, isDeleted: false },
          include: {
            stepType: true,
            dependencies: {
              where: { isActive: true, isDeleted: false },
              include: {
                dependencyType: true,
                dependsOnStep: {
                  select: {
                    id: true,
                    stepCode: true,
                    stepName: true,
                  },
                },
              },
            },
          },
          orderBy: { stepOrder: "asc" },
        },
        workflowCategory: true,
      },
    });

    if (!workflow) {
      throw ResponseFactory.notFound(
        `Workflow definition not found: ${workflowCode}`,
      );
    }

    // Log dependency information for debugging
    workflow.steps.forEach((step) => {
      if (step.dependencies && step.dependencies.length > 0) {
        this.logger.debug("Step has dependencies", {
          stepCode: step.stepCode,
          dependencies: step.dependencies.map((d) => ({
            dependsOn: d.dependsOnStep.stepCode,
            type: d.dependencyType.keyName,
            condition: d.conditionExpression,
          })),
        });
      }
    });

    return workflow;
  }

  /**
   * Load insurer-specific workflow configurations
   */
  private async loadInsurerWorkflowConfigs(
    workflowId: string,
    insurerRegistryId: string,
  ): Promise<any[]> {
    return this.prisma.insurerWorkflowConfig.findMany({
      where: {
        workflowId,
        iRegistryId: insurerRegistryId,
        isActive: true,
        isDeleted: false,
      },
      include: {
        workflowStep: {
          include: {
            stepType: true,
            dependencies: true,
          },
        },
      },
    });
  }

  private mergeInsurerWorkflow(baseWorkflow: any, insurerConfigs: any[]): any {
    const mergedWorkflow = JSON.parse(JSON.stringify(baseWorkflow));

    // If insurer has explicit step configs, filter to only those steps
    const insurerStepIds = new Set(
      insurerConfigs
        .filter((c) => c.workflowStepId)
        .map((c) => c.workflowStepId),
    );

    if (insurerStepIds.size > 0) {
      // Keep only steps that are in the insurer's config
      mergedWorkflow.steps = mergedWorkflow.steps.filter((step: any) =>
        insurerStepIds.has(step.id),
      );
    }

    // Build stepCode → step map from filtered steps
    const stepMap = new Map<string, any>();
    mergedWorkflow.steps.forEach((step: any) => {
      stepMap.set(step.stepCode, step);
    });

    for (const config of insurerConfigs) {
      if (!config.workflowStepId) {
        this.mergeConfig(mergedWorkflow, config.configType, config.configValue);
        continue;
      }

      this.applyStepLevelConfig(mergedWorkflow, stepMap, config);
    }

    mergedWorkflow.steps.sort((a: any, b: any) => a.stepOrder - b.stepOrder);

    return mergedWorkflow;
  }
  private applyStepLevelConfig(
    workflow: any,
    stepMap: Map<string, any>,
    config: any,
  ) {
    const insurerStep = config.workflowStep;
    if (!insurerStep) return;

    const stepCode = insurerStep.stepCode;
    const baseStep = stepMap.get(stepCode);

    if (baseStep) {
      //  Merge into existing step
      this.mergeConfig(baseStep, config.configType, config.configValue);
    } else {
      // Add insurer-only step
      const newStep = {
        ...insurerStep,
        isInsurerOverride: true,
      };

      this.mergeConfig(newStep, config.configType, config.configValue);

      workflow.steps.push(newStep);
      stepMap.set(stepCode, newStep);
    }
  }
  private mergeConfig(target: any, configType: string, configValue: any) {
    if (!configType || configValue == null) return;

    switch (configType) {
      case "timeout":
        target.timeout ??= configValue;
        break;

      case "retryPolicy":
      case "stepConfig":
      case "parameters":
      case "validation":
      case "transform":
        target[configType] = {
          ...(target[configType] || {}),
          ...configValue,
        };
        break;

      case "conditional":
        target.conditional = configValue;
        break;

      default:
        target[configType] =
          typeof configValue === "object"
            ? { ...(target[configType] || {}), ...configValue }
            : configValue;

        this.logger.debug("Merged custom config type", {
          configType,
        });
    }
  }
  /**
   * Create workflow instance in database
   */
  private async createWorkflowInstance(
    workflowDictionaryId: string,
    insurerRegistryId: string,
    workFlowInPut: Record<string, any>,
    metadata?: Record<string, any>,
    entityTypeIdId?: string,
    entityId?: string,
    workflowCode?: string,
  ): Promise<any> {
    const code = String(workflowCode || "").toUpperCase();

    let stageKey: string | undefined = undefined;

    let instanceKey: string | undefined;

    if (code.includes("POLICY") || code.includes("DOCUMENT") || code.includes("VERIFY")) {
      const explicitKey =
        workFlowInPut?.instanceKey &&
          String(workFlowInPut.instanceKey).trim() &&
          !String(workFlowInPut.instanceKey).startsWith("PY") &&
          !String(workFlowInPut.instanceKey).startsWith("Q0") &&
          !String(workFlowInPut.instanceKey).startsWith("PR")
          ? String(workFlowInPut.instanceKey).trim()
          : undefined;

      instanceKey =
        (workFlowInPut?.policyNo && String(workFlowInPut.policyNo).trim()) ||
        (workFlowInPut?.policyNumber && String(workFlowInPut.policyNumber).trim()) ||
        (workFlowInPut?.policyId && String(workFlowInPut.policyId).trim()) ||
        explicitKey ||
        undefined;
    } else {
      if (code.includes("PAYMENT") || code.includes("PYMT") || code.includes("PAY")) {
        stageKey =
          workFlowInPut?.paymentId ||
          workFlowInPut?.payment_id ||
          workFlowInPut?.orderId ||
          workFlowInPut?.transactionId ||
          workFlowInPut?.Transaction_ID ||
          undefined;
      } else if (code.includes("PROPOSAL")) {
        stageKey =
          workFlowInPut?.proposalId ||
          workFlowInPut?.proposalNumber ||
          workFlowInPut?.proposalNo ||
          undefined;
      } else if (code.includes("QUOTE")) {
        stageKey =
          workFlowInPut?.quoteNumber ||
          workFlowInPut?.quoteId ||
          workFlowInPut?.quote_Id ||
          undefined;
      }

      // Resolve the incoming instanceKey reference (most specific first: stageKey -> Policy -> Payment -> Proposal -> Quote)
      instanceKey =
        stageKey ||
        workFlowInPut?.instanceKey ||
        // Policy
        workFlowInPut?.policyNo ||
        workFlowInPut?.policyNumber ||
        workFlowInPut?.policyId ||
        // Payment
        workFlowInPut?.paymentId ||
        workFlowInPut?.payment_id ||
        workFlowInPut?.orderId ||
        workFlowInPut?.transactionId ||
        workFlowInPut?.Transaction_ID ||
        // Proposal
        workFlowInPut?.proposalId ||
        workFlowInPut?.proposalNumber ||
        workFlowInPut?.proposalNo ||
        // Quote (LAST!)
        workFlowInPut?.quoteNumber ||
        workFlowInPut?.quoteId ||
        workFlowInPut?.quote_Id ||
        undefined;
    }

    // Resolve user ID and user_name from metadata (or workFlowInPut.metadata)
    const meta = metadata || workFlowInPut?.metadata;
    const userId = String(meta?.createdBy || workFlowInPut?.userId || "system");
    const userName = meta?.username || workFlowInPut?.user_name;

    return await this.prisma.workflowInstance.create({
      data: {
        workflowDictionaryId,
        instanceKey: instanceKey != null ? String(instanceKey) : undefined,
        iRegistryId: insurerRegistryId,
        workflowStatus: "running",
        contextData: {
          ...workFlowInPut,
          metadata: {
            ...meta,
            createdBy: userId,
            updatedBy: userId,
            ...(userName ? { username: userName } : {}),
          },
          ...(userName ? { user_name: userName } : {}),
        },
        entityTypeId: entityTypeIdId,
        entityId,
        startedBy: userId,
        createdBy: userId,
        startedAt: new Date(),
      },
    });
  }

  /**
   * Update workflow instance with final status
   */
  // private async updateWorkflowInstance(
  //   workflowInstanceId: string,
  //   statusName: any,
  //   executionResult: any,
  // ): Promise<void> {
  //   try {
  //     const isFinalStatus = statusName === "completed" || statusName === "failed";
  //     await this.prisma.workflowInstance.update({
  //       where: { id: workflowInstanceId },
  //       data: {
  //         workflowStatus: statusName,
  //         errorMessage: executionResult.error?.message || null,
  //         completedAt: isFinalStatus ? new Date() : null,
  //       },
  //     });
  //   } catch (error) {
  //     this.logger.error("Failed to update workflow instance", {
  //       workflowInstanceId,
  //       error: error.message,
  //     });
  //     // Don't throw here as this is a cleanup operation
  //   }
  // }
  private async updateWorkflowInstance(
    workflowInstanceId: string,
    statusName: any,
    executionResult: any,
  ): Promise<void> {
    try {
      const isFinalStatus =
        statusName === "completed" || statusName === "failed";

      const resolvedInstanceKey =
        executionResult?.instanceKey ||
        executionResult?.outputData?.instanceKey;

      // ✅ FIX: Don't overwrite if already in a final status
      await this.prisma.workflowInstance.updateMany({
        where: {
          id: workflowInstanceId,
          workflowStatus: { notIn: ["completed", "failed", "cancelled"] }, // ← only update if not already final
        },
        data: {
          workflowStatus: statusName,
          errorMessage: executionResult.error?.message || null,
          completedAt: isFinalStatus ? new Date() : null,
          ...(resolvedInstanceKey ? { instanceKey: String(resolvedInstanceKey) } : {}),
        },
      });

      // Ensure the generated instanceKey is updated on the workflow instance
      if (resolvedInstanceKey) {
        await this.prisma.workflowInstance
          .update({
            where: { id: workflowInstanceId },
            data: {
              instanceKey: String(resolvedInstanceKey),
            },
          })
          .catch((err) =>
            this.logger.warn(
              `Failed to sync instanceKey on workflow completion: ${err.message}`,
            ),
          );
      }
    } catch (error) {
      this.logger.error("Failed to update workflow instance", {
        workflowInstanceId,
        error: error.message,
      });
    }
  }
  /**
   * Resolve EntityType code based on workflowCode naming convention
   */
  private resolveEntityTypeCode(workflowCode: string): string | null {
    if (workflowCode.includes("CALLBACK")) {
      return "CALLBACK";
    }

    const isHealth = workflowCode.startsWith("HLTH_");
    const isMotor = workflowCode.startsWith("MTOR_");

    // Handle standard prefixed workflow codes
    if (isHealth || isMotor) {
      const prefix = isHealth ? "HEALTH_" : "MOTOR_";
      if (workflowCode.includes("QUOTE")) return prefix + "QUICK_QUOTE";
      if (workflowCode.includes("PYMT") || workflowCode.includes("PAYMENT"))
        return prefix + "PAYMENT";
      if (workflowCode.includes("PROPOSAL")) return prefix + "SAVE_PROPOSAL";
    }

    // Handle callback workflow codes (e.g. PAYMENT_CALLBACK_WF)
    // These will fall through to the contextual fallback in createExecuteWorkFlow,
    // so return null here to allow context-based detection.
    return null;
  }

  /**
   * Fetch GHI Domain master data and decrypt
   */
  async getGhiDomain(data: {
    productCode: string;
    domainName: string;
  }): Promise<any> {
    try {
      this.logger.log("Executing GHI getDomain API request", data);

      const operationId = "43780a5c-b466-4130-ae41-6b538ae26a95";

      // 1. Fetch API operation from api_engine
      const apiOperation = await this.grpcValidator.verify<any>(
        "api_engine",
        "GetApiOperation",
        { id: operationId },
        "API operation",
        { returnData: true },
      );

      if (!apiOperation) {
        throw ResponseFactory.notFound(
          `API operation not found: ${operationId}`,
        );
      }

      // 2. Fetch API endpoint from api_engine
      const apiEndpoint = await this.grpcValidator.verify<any>(
        "api_engine",
        "GetApiEndPoint",
        { id: apiOperation.apiEndpointId },
        "API endpoint",
        { returnData: true },
      );

      if (!apiEndpoint) {
        throw ResponseFactory.notFound(
          `API endpoint not found: ${apiOperation.apiEndpointId}`,
        );
      }

      // 3. Resolve protocol and auth type name
      const protocolName = await this.resolveKeyValueName(
        apiOperation.protocolId,
      );
      const authTypeName = apiEndpoint.authTypeId
        ? await this.resolveKeyValueName(apiEndpoint.authTypeId)
        : undefined;

      // 4. Invoke HttpClientService to execute request
      const response = await this.httpClient.executeRequest(
        apiEndpoint,
        apiOperation,
        data,
        apiEndpoint.retryPolicy,
        protocolName,
        authTypeName,
      );

      this.logger.log("GHI getDomain API call completed successfully", {
        statusCode: response.statusCode,
        duration: response.duration,
      });

      return {
        success: true,
        message: "GHI getDomain retrieved successfully",
        data: JSON.stringify(response.body),
      };
    } catch (error) {
      this.logger.error("Failed to execute GHI getDomain request", {
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        message: error.message || "Failed to execute GHI getDomain request",
        error: {
          code: error.error?.code || "GHI_GET_DOMAIN_FAILED",
          message: error.message,
        },
      };
    }
  }

  private async resolveKeyValueName(kvId: string): Promise<string> {
    try {
      const result = await this.grpcValidator.execute<any>(
        "api_engine",
        "GetApiEngineKeyValueStore",
        { id: kvId },
      );

      if (!result || !result.code) {
        throw ResponseFactory.internalError(
          `Key-value entry not found: ${kvId}`,
        );
      }

      return result.code;
    } catch (error) {
      this.logger.error(`Failed to resolve key-value name`, {
        kvId,
        error: error.message,
      });

      throw ResponseFactory.internalError(
        `Failed to resolve configuration: ${error.message}`,
      );
    }
  }

  /**
   * Resolve next workflow code using WorkflowJourney engine with fallback rules
   */
  public async resolveNextWorkflowCode(
    workflowCode: string,
    contextData?: any,
    gInsurerId?: string,
    gProductId?: string,
  ): Promise<string | null> {
    if (!workflowCode) return null;

    if (contextData?.nextWorkflowCode) {
      return contextData.nextWorkflowCode;
    }

    const codeUpper = workflowCode.toUpperCase();
    const isMotor =
      codeUpper.includes("MTOR") ||
      codeUpper.includes("MOTOR") ||
      contextData?.productCategory === "motor";

    const defaultProductId = isMotor
      ? "683ce302-7eae-404c-ae21-21059d07a283"
      : "286e0c4f-47b5-41e6-a841-d780cf7c1edd";

    const productId =
      gProductId ||
      contextData?.gProductId ||
      contextData?.productId ||
      defaultProductId;
    const insurerId =
      gInsurerId || contextData?.gInsurerId || contextData?.insurerId || null;
    const subProductId =
      contextData?.gSubProductId || contextData?.subProductId || null;

    try {
      const journey = await this.workflowJourneyService.getNextWorkflow({
        gProductId: productId,
        currentWorkflowCode: workflowCode,
        gInsurerId: insurerId,
        gSubProductId: subProductId,
      });

      if (journey?.nextWorkflowCode) {
        return journey.nextWorkflowCode;
      }
    } catch (err) {
      this.logger.error(
        "Failed to resolve next workflow from WorkflowJourney engine",
        err,
      );
    }

    if (
      codeUpper.includes("HLTH") ||
      codeUpper.includes("HEALTH") ||
      codeUpper.includes("GHI")
    ) {
      if (codeUpper.includes("QUOTE")) return "HLTH_PROPOSAL_WF";
      if (codeUpper.includes("PROPOSAL")) return "HLTH_PYMT_WF";
      if (codeUpper.includes("PYMT") || codeUpper.includes("PAYMENT"))
        return "HLTH_POLICY_DOWNLOAD_WF";
    }

    if (codeUpper.includes("MTOR") || codeUpper.includes("MOTOR")) {
      if (codeUpper.includes("QUOTE")) return "MTOR_PROPOSAL_WF";
      if (codeUpper.includes("PROPOSAL")) return "MTOR_PYMT_WF";
      if (codeUpper.includes("PYMT") || codeUpper.includes("PAYMENT"))
        return "MTOR_POLICY_DOWNLOAD_WF";
    }

    return null;
  }

  /**
   * Helper to extract proposer name from workflow context
   */
  private extractProposerNameFromContext(ctx: any): string {
    if (!ctx) return "";
    const p = ctx.proposer || ctx.workFlowInPut?.proposer;
    if (p) {
      const first = (p.firstName || "").trim();
      const last = (p.lastName || "").trim();
      const name = `${first} ${last}`.trim();
      if (name) return name;
      if (p.fullName?.trim()) return p.fullName.trim();
    }
    const rootFirst = (
      ctx.firstName ||
      ctx.workFlowInPut?.firstName ||
      ""
    ).trim();
    const rootLast = (ctx.lastName || ctx.workFlowInPut?.lastName || "").trim();
    return `${rootFirst} ${rootLast}`.trim();
  }

  /**
   * List journey workflows grouped by entityId and userId
   */
  async listJourneyWorkflows(query: {
    entityId?: string;
    userId?: string;
    page?: number;
    limit?: number;
    status?: string;
    gProductId?: string;
  }): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
    success: boolean;
    message: string;
  }> {
    try {
      const {
        entityId,
        userId,
        page = 1,
        limit = 10,
        status,
        gProductId,
      } = query;

      const where: any = {
        isDeleted: false,
        entityId: { not: null },
      };

      if (entityId) where.entityId = entityId;
      if (userId) where.createdBy = userId;
      if (status) where.workflowStatus = status;
      if (gProductId) {
        where.workflowDefinition = { gProductId };
      }

      const instances = await this.prisma.workflowInstance.findMany({
        where,
        include: {
          workflowDefinition: {
            select: {
              code: true,
              name: true,
              gProductId: true,
              gSubProductId: true,
            },
          },
          stepInstances: {
            select: {
              id: true,
              stepStatus: true,
              errorMessage: true,
              startedAt: true,
              completedAt: true,
              step: {
                select: {
                  stepCode: true,
                  stepName: true,
                },
              },
            },
            orderBy: { startedAt: "asc" },
          },
        },
        orderBy: { startedAt: "desc" },
      });

      const journeyMap = new Map<string, any>();

      for (const wf of instances) {
        const journeyKey = `${wf.entityId}:::${wf.createdBy || "system"}`;
        const ctx = (wf.contextData as any) || {};
        const meta = ctx.metadata || {};
        const userName =
          meta.username ||
          meta.user?.username ||
          ctx.user_name ||
          (wf.createdBy && wf.createdBy !== "system" ? wf.createdBy : "") ||
          "system";

        // User requirement: lastStepStatus represents the latest workflow code executed for that entity
        const lastWorkflowCode = wf.workflowDefinition?.code || "";

        const inputData = ctx.workFlowInPut || {};
        const extractedProposer = this.extractProposerNameFromContext(ctx);
        const extractedVariant =
          ctx.variantName ||
          inputData.variantName ||
          ctx.planName ||
          inputData.planName ||
          "";
        const extractedSubProduct =
          ctx.gSubProductName ||
          inputData.gSubProductName ||
          ctx.subProductName ||
          inputData.subProductName ||
          ctx.planName ||
          inputData.planName ||
          ctx.productName ||
          inputData.productName ||
          "";
        const extractedCompany =
          ctx.companyName ||
          inputData.companyName ||
          ctx.insurerName ||
          inputData.insurerName ||
          "";
        const extractedProposalNo =
          ctx.proposalNumber || inputData.proposalNumber || "";
        const extractedPolicyNo =
          ctx.policyNumber || inputData.policyNumber || "";
        const extractedTransactionId =
          ctx.transactionId || inputData.transactionId || wf.instanceKey || "";
        const extractedInsurerId =
          ctx.insurerId ||
          inputData.insurerId ||
          ctx.insurerCode ||
          inputData.insurerCode ||
          wf.iRegistryId ||
          "";
        const extractedPaymentAmount =
          Number(
            ctx.paymentAmount ??
            inputData.paymentAmount ??
            ctx.amount ??
            inputData.amount ??
            ctx.finalPremium ??
            inputData.finalPremium ??
            ctx.totalPremium ??
            inputData.totalPremium ??
            ctx.grossPremium ??
            inputData.grossPremium ??
            ctx.premiumAmount ??
            inputData.premiumAmount ??
            ctx.netPremium ??
            inputData.netPremium ??
            ctx.premium ??
            inputData.premium ??
            0,
          ) || 0;

        if (!journeyMap.has(journeyKey)) {
          journeyMap.set(journeyKey, {
            entityId: wf.entityId,
            userId: wf.createdBy || "system",
            user_name: userName,
            userName,
            agentName: userName,
            startedAt: (
              wf.startedAt ||
              wf.createdAt ||
              new Date()
            ).toISOString(),
            updatedAt: (
              wf.completedAt ||
              wf.updatedAt ||
              new Date()
            ).toISOString(),
            latestStatus: wf.workflowStatus,
            lastStepStatus: lastWorkflowCode,
            gProductId: wf.workflowDefinition?.gProductId || undefined,
            gSubProductId: wf.workflowDefinition?.gSubProductId || undefined,
            gSubProductName: extractedSubProduct,
            variantName: extractedVariant,
            companyName: extractedCompany,
            insurerId: extractedInsurerId,
            proposalNumber: extractedProposalNo,
            policyNumber: extractedPolicyNo,
            transactionId: extractedTransactionId,
            proposerName: extractedProposer,
            iRegistryId: wf.iRegistryId || undefined,
            paymentAmount: extractedPaymentAmount,
            workflows: [],
          });
        }

        const group = journeyMap.get(journeyKey);
        if (group.user_name === "system" && userName !== "system") {
          group.user_name = userName;
          group.userName = userName;
          group.agentName = userName;
        }

        if (!group.lastStepStatus && lastWorkflowCode) {
          group.lastStepStatus = lastWorkflowCode;
        }
        if (!group.paymentAmount && extractedPaymentAmount) {
          group.paymentAmount = extractedPaymentAmount;
        }
        if (!group.proposerName && extractedProposer) {
          group.proposerName = extractedProposer;
        }
        if (!group.variantName && extractedVariant) {
          group.variantName = extractedVariant;
        }
        if (!group.gSubProductName && extractedSubProduct) {
          group.gSubProductName = extractedSubProduct;
        }
        if (!group.companyName && extractedCompany) {
          group.companyName = extractedCompany;
        }
        if (!group.proposalNumber && extractedProposalNo) {
          group.proposalNumber = extractedProposalNo;
        }
        if (!group.policyNumber && extractedPolicyNo) {
          group.policyNumber = extractedPolicyNo;
        }
        if (!group.transactionId && extractedTransactionId) {
          group.transactionId = extractedTransactionId;
        }
        if (!group.insurerId && extractedInsurerId) {
          group.insurerId = extractedInsurerId;
        }
        if (!group.iRegistryId && wf.iRegistryId) {
          group.iRegistryId = wf.iRegistryId;
        }

        const wfStartedAt = wf.startedAt || wf.createdAt;
        const wfUpdatedAt = wf.completedAt || wf.updatedAt;

        if (wfStartedAt && new Date(wfStartedAt) < new Date(group.startedAt)) {
          group.startedAt = wfStartedAt.toISOString();
        }
        if (wfUpdatedAt && new Date(wfUpdatedAt) > new Date(group.updatedAt)) {
          group.updatedAt = wfUpdatedAt.toISOString();
        }

        group.workflows.push({
          workflowInstanceId: wf.id,
          workflowCode: wf.workflowDefinition?.code || "",
          workflowName: wf.workflowDefinition?.name || "",
          status: wf.workflowStatus,
          instanceKey: wf.instanceKey || undefined,
          startedAt: (wfStartedAt || new Date()).toISOString(),
          completedAt: wf.completedAt
            ? wf.completedAt.toISOString()
            : undefined,
          errorMessage: wf.errorMessage || undefined,
          steps: (wf.stepInstances || []).map((si: any) => ({
            stepInstanceId: si.id,
            stepCode: si.step?.stepCode || "",
            stepName: si.step?.stepName || "",
            status: si.stepStatus,
            startedAt: si.startedAt ? si.startedAt.toISOString() : undefined,
            completedAt: si.completedAt
              ? si.completedAt.toISOString()
              : undefined,
            errorMessage: si.errorMessage || undefined,
          })),
        });
      }

      // Dedicated health proposer and fallback resolution for journey groups
      for (const group of journeyMap.values()) {
        if (!group.proposerName) {
          try {
            const latestHealthWf = await this.prisma.workflowInstance.findFirst(
              {
                where: {
                  entityId: group.entityId,
                  isDeleted: false,
                  OR: [
                    {
                      workflowDictionaryId:
                        "d9b33167-8a66-469b-b7c3-c2cd769f2f36",
                    },
                    { workflowDefinition: { code: { startsWith: "HLTH_" } } },
                  ],
                },
                orderBy: { startedAt: "desc" },
                select: { contextData: true },
              },
            );
            if (latestHealthWf?.contextData) {
              const pName = this.extractProposerNameFromContext(
                latestHealthWf.contextData,
              );
              if (pName) {
                group.proposerName = pName;
              }
            }
          } catch (lookupErr: any) {
            this.logger.warn(
              `Failed to resolve health proposerName for entity ${group.entityId}: ${lookupErr?.message}`,
            );
          }
        }
        group.proposerName = group.proposerName || "";
        group.lastStepStatus = group.lastStepStatus || group.latestStatus || "";
        group.gSubProductName = group.gSubProductName || "";
        group.variantName = group.variantName || "";
        group.companyName = group.companyName || "";
        group.proposalNumber = group.proposalNumber || "";
        group.policyNumber = group.policyNumber || "";
        group.transactionId = group.transactionId || "";
        group.insurerId = group.insurerId || "";
        group.paymentAmount = group.paymentAmount || 0;
      }

      const allGroups = Array.from(journeyMap.values());
      const total = allGroups.length;
      const pageNum = Number(page) || 1;
      const limitNum = Number(limit) || 10;
      const paginatedGroups = allGroups.slice(
        (pageNum - 1) * limitNum,
        pageNum * limitNum,
      );

      return {
        items: paginatedGroups,
        total,
        page: pageNum,
        limit: limitNum,
        success: true,
        message: "Journey workflows fetched successfully",
      };
    } catch (error) {
      this.logger.error("Failed to list journey workflows", {
        error: error.message,
      });
      return {
        items: [],
        total: 0,
        page: Number(query.page) || 1,
        limit: Number(query.limit) || 10,
        success: false,
        message: error.message,
      };
    }
  }
}
