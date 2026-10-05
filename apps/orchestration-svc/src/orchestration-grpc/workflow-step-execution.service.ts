import { Injectable, Logger } from "@nestjs/common";
import {
  StepExecutionRequest,
  StepExecutionResponse,
  StepExecutionError,
  StepExecutionMetadata,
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
} from "./interfaces";
import { PrismaService } from "../prisma/prisma.service";
import { StatusService } from "../status/status.service";
import { StepExecutorService } from "../orchestrator-module/step-executor.service";
import { log } from "util";

@Injectable()
export class WorkflowStepExecutionService {
  private readonly logger: Logger = new Logger(
    WorkflowStepExecutionService.name,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly stepExecutor: StepExecutorService,
    private readonly statusService: StatusService,
  ) {}

  /**
   * Execute workflow step via gRPC
   */
  async executeStep(
    request: StepExecutionRequest,
  ): Promise<StepExecutionResponse> {
    const startTime: number = Date.now();

    // ✅ FIX: Access fields using snake_case (as they come from proto)
    const stepInstanceId =
      (request as any).step_instance_id || request.stepInstanceId;
    const stepId = (request as any).step_id || request.stepId;
    const stepCode = (request as any).step_code || request.stepCode;
    const workflowInstanceId =
      (request as any).workflow_instance_id || request.workflowInstanceId;
    const inputJson = (request as any).input_json || request.inputJson;
    const executionContextJson =
      (request as any).execution_context_json || request.executionContextJson;
    const configJson = (request as any).config_json || request.configJson;
    const retryCount = (request as any).retry_count ?? request.retryCount ?? 0;

    this.logger.debug("🔍 gRPC Request Received", {
      stepInstanceId,
      stepId,
      stepCode,
      workflowInstanceId,
      hasStepInstanceId: !!stepInstanceId,
    });

    // ✅ Validate required fields
    if (!stepInstanceId || !stepId || !stepCode || !workflowInstanceId) {
      const missingFields: any = [];
      if (!stepInstanceId) missingFields.push("step_instance_id");
      if (!stepId) missingFields.push("step_id");
      if (!stepCode) missingFields.push("step_code");
      if (!workflowInstanceId) missingFields.push("workflow_instance_id");

      const errorMsg = `Missing required fields: ${missingFields.join(", ")}`;
      this.logger.error(errorMsg, { request });

      return this.createErrorResponse(
        "INVALID_REQUEST",
        errorMsg,
        false,
        Date.now() - startTime,
        retryCount,
      );
    }

    try {
      // Parse JSON strings back to objects
      const input: Record<string, any> = this.safeJsonParse(inputJson, {});
      const executionContext: Record<string, any> = this.safeJsonParse(
        executionContextJson,
        {},
      );
      const config: any = this.safeJsonParse(configJson, {});

      // 1. Mark step as running
      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstanceId }, // ✅ Now has the correct value
        data: {
          stepStatus: "running",
          startedAt: new Date(),
        },
      });

      this.logger.debug("Step instance marked as running", {
        stepInstanceId,
      });

      // 2. Fetch full step details from database
      const step = await this.prisma.workflowStep.findUnique({
        where: { id: stepId }, // ✅ Now has the correct value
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
      });

      if (!step) {
        throw new Error(`Step not found: ${stepId}`);
      }

      this.logger.debug("Step details loaded from database", {
        stepId: step.id,
        stepCode: step.stepCode,
        stepType: step.stepType?.code,
        hasDependencies: (step.dependencies?.length || 0) > 0,
      });

      // 3. Execute the step using StepExecutorService
      const result: any = await this.stepExecutor.executeStep(
        { id: stepInstanceId },
        { ...step, config },
        input,
        executionContext,
      );

      this.logger.debug("Step execution completed", {
        stepCode,
        success: result.success,
        hasOutput: !!result.outputData,
      });

      const instanceKey = this.extractInstanceKey(
        result.outputData,
        config || step?.config,
      );

      if (instanceKey) {
        this.attachInstanceKeyToOutput(
          result.outputData,
          instanceKey,
          config || step?.config,
        );
      }

      // 4. Update step instance with result
      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstanceId },
        data: {
          stepStatus: result.success ? "completed" : "failed",
          outputData: result.outputData || undefined,
          inputData: result.metadata?.transformedRequest || undefined,
          instanceKey: instanceKey != null ? String(instanceKey) : undefined,
          errorMessage: result.error?.message || null,
          completedAt: new Date(),
        },
      });

      const durationMs: number = Date.now() - startTime;

      this.logger.log(
        `${result.success ? "✅" : "❌"} gRPC: Step ${stepCode}: ${
          result.success ? "SUCCESS" : "FAILED"
        } (${durationMs}ms)`,
      );

      // 5. Check if workflow is complete
      await this.checkWorkflowCompletion(workflowInstanceId);

      const response = new StepExecutionResponse();
      response.success = result.success;
      response.outputDataJson = result.outputData
        ? JSON.stringify(result.outputData)
        : undefined;

      if (result.error) {
        const error = new StepExecutionError();
        error.code = result.error.code || "STEP_EXECUTION_ERROR";
        error.message = result.error.message || "Unknown error";
        error.userMessage = result.error.userMessage;
        error.retryable = result.error.retryable || false;
        error.detailsJson = result.error.details
          ? JSON.stringify(result.error.details)
          : undefined;
        response.error = error;
      }

      const metadata = new StepExecutionMetadata();
      metadata.durationMs = durationMs;
      metadata.retryCount = retryCount;
      metadata.statusCode = result.metadata?.statusCode;
      metadata.timestamp = new Date().toISOString();
      response.metadata = metadata;

      return response;
    } catch (error) {
      return this.handleExecutionError(
        error,
        stepInstanceId,
        stepCode,
        Date.now() - startTime,
        retryCount,
      );
    }
  }

  /**
   * Get step status
   */
  async getStepStatus(request: StepStatusRequest): Promise<StepStatusResponse> {
    try {
      this.logger.debug("gRPC: Getting step status", {
        stepInstanceId: request.stepInstanceId,
      });

      const stepInstance = await this.prisma.workflowStepInstance.findUnique({
        where: { id: request.stepInstanceId },
      });

      if (!stepInstance) {
        throw new Error(`Step instance not found: ${request.stepInstanceId}`);
      }

      const response = new StepStatusResponse();
      response.status = stepInstance.stepStatus;
      response.outputDataJson = stepInstance.outputData
        ? JSON.stringify(stepInstance.outputData)
        : undefined;
      response.errorMessage = stepInstance.errorMessage || undefined;
      response.startedAt = stepInstance.startedAt?.toISOString();
      response.completedAt = stepInstance.completedAt?.toISOString();

      return response;
    } catch (error) {
      this.logger.error("Failed to get step status", {
        stepInstanceId: request.stepInstanceId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get workflow status
   */
  async getWorkflowStatus(
    request: WorkflowStatusRequest,
  ): Promise<WorkflowStatusResponse> {
    try {
      this.logger.debug("gRPC: Getting workflow status", {
        workflowInstanceId: request.workflowInstanceId,
      });

      const workflowInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: request.workflowInstanceId },
        include: {
          stepInstances: {
            where: { isDeleted: false },
          },
        },
      });

      if (!workflowInstance) {
        throw new Error(
          `Workflow instance not found: ${request.workflowInstanceId}`,
        );
      }

      const totalSteps: number = workflowInstance.stepInstances.length;
      const completedSteps: number = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "completed",
      ).length;
      const failedSteps: number = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "failed",
      ).length;
      const pendingSteps: number = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "pending" || s.stepStatus === "running",
      ).length;

      const response = new WorkflowStatusResponse();
      response.status = workflowInstance.workflowStatus;
      response.startedAt = workflowInstance.startedAt?.toISOString();
      response.completedAt = workflowInstance.completedAt?.toISOString();
      response.totalSteps = totalSteps;
      response.completedSteps = completedSteps;
      response.failedSteps = failedSteps;
      response.pendingSteps = pendingSteps;
      response.contextDataJson = workflowInstance.contextData
        ? JSON.stringify(workflowInstance.contextData)
        : undefined;

      return response;
    } catch (error) {
      this.logger.error("Failed to get workflow status", {
        workflowInstanceId: request.workflowInstanceId,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get detailed workflow status
   */
  async getDetailedStatus(
    request: GetStatusRequest,
  ): Promise<GetStatusResponse> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

      const result = await this.statusService.getStatus(request.id, meta);

      const response = new GetStatusResponse();
      response.workflowInstanceId = result.workflowInstanceId;
      response.workflowCode = result.workflowCode;
      response.workflowStatus = result.workflowStatus;
      response.workflowStatusCode = result.workflowStatusCode;
      response.currentStepCode = result.currentStepCode;
      response.currentStepOrder = result.currentStepOrder;
      response.currentStepStatus = result.currentStepStatus;
      response.completionPercentage = result.completionPercentage;
      response.elapsedTime = result.elapsedTime;
      response.estimatedTime = result.estimatedTime;
      response.currentStepJson = result.currentStep
        ? JSON.stringify(result.currentStep)
        : undefined;
      response.nextActionJson = result.nextAction
        ? JSON.stringify(result.nextAction)
        : undefined;
      response.totalSteps = result.totalSteps;
      response.stepsJson = JSON.stringify(result.steps);
      response.errors = result.errors;

      return response;
    } catch (error) {
      this.logger.error("Failed to get detailed status", {
        workflowInstanceId: request.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get current step
   */
  async getCurrentStep(
    request: GetCurrentStepRequest,
  ): Promise<GetCurrentStepResponse> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

      const result: any = await this.statusService.getCurrentStep(
        request.id,
        meta,
      );

      const response = new GetCurrentStepResponse();
      response.workflowInstanceId = result.workflowInstanceId;
      response.stepJson = result.Step ? JSON.stringify(result.Step) : undefined;
      response.totalSteps = result.totalSteps;
      response.stepsJson = JSON.stringify(result.steps);

      return response;
    } catch (error) {
      this.logger.error("Failed to get current step", {
        workflowInstanceId: request.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Pause workflow
   */
  async pauseWorkflow(request: WorkflowPause): Promise<WorkflowPauseResponse> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

      const result = await this.statusService.workflowPause({
        ...request,
        meta,
      });

      const response = new WorkflowPauseResponse();
      response.workflowInstanceId = result.workflowInstanceId;
      response.workflowStatus = result.workflowStatus;
      response.currentStepCode = result.currentStepCode;
      response.currentStepName = result.currentStepName;
      response.currentStepOrder = result.currentStepOrder;
      response.currentStepStatus = result.currentStepStatus;

      return response;
    } catch (error) {
      this.logger.error("Failed to pause workflow", {
        workflowInstanceId: request.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Resume workflow
   */
  async resumeWorkflow(
    request: WorkflowResume,
  ): Promise<WorkflowResumeResponse> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

      const result = await this.statusService.workflowResume({
        ...request,
        meta,
      });

      const response = new WorkflowResumeResponse();
      response.workflowInstanceId = result.workflowInstanceId;
      response.workflowStatus = result.workflowStatus;
      response.currentStepCode = result.currentStepCode;
      response.currentStepName = result.currentStepName;
      response.currentStepOrder = result.currentStepOrder;
      response.currentStepStatus = result.currentStepStatus;

      return response;
    } catch (error) {
      this.logger.error("Failed to resume workflow", {
        workflowInstanceId: request.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Cancel workflow
   */
  async cancelWorkflow(
    request: WorkflowCancel,
  ): Promise<WorkflowCancelResponse> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

      const result = await this.statusService.workflowCancel({
        ...request,
        meta,
      });

      const response = new WorkflowCancelResponse();
      response.workflowInstanceId = result.workflowInstanceId;
      response.workflowStatus = result.workflowStatus;
      response.currentStepCode = result.currentStepCode;

      return response;
    } catch (error) {
      this.logger.error("Failed to cancel workflow", {
        workflowInstanceId: request.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Complete workflow step
   */
  async completeWorkflow(
    request: WorkflowComplete,
  ): Promise<WorkflowCompleteResponse> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;
      const workflowInput = request.workflowInputJson
        ? JSON.parse(request.workflowInputJson)
        : {};

      const result = await this.statusService.workflowComplete({
        id: request.id,
        stepStatus: request.stepStatus,
        workflowInput,
        meta,
      });

      const response = new WorkflowCompleteResponse();
      response.workflowInstanceId = result.workflowInstanceId;
      response.workflowStatus = result.workflowStatus;
      response.currentStepCode = result.currentStepCode;
      response.currentStepName = result.currentStepName;
      response.currentStepOrder = result.currentStepOrder;
      response.currentStepStatus = result.currentStepStatus;

      return response;
    } catch (error) {
      this.logger.error("Failed to complete workflow", {
        workflowInstanceId: request.id,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get workflow result
   */
  async getWorkflowResult(
    request: GetWorkflowResultRequest,
  ): Promise<GetWorkflowResultResponseGrpc> {
    const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

    const result = await this.statusService.getWorkflowResult({
      id: request.workflowInstanceId,
      includeStepDetails: request.includeStepDetails,
      includeContextData: request.includeContextData,
      meta,
    });

    const response = new GetWorkflowResultResponseGrpc();
    response.workflowInstanceId = result.workflowInstanceId;
    response.workflowStatus = result.workflowStatus;

    response.resultDataJson = JSON.stringify(result.resultData ?? {});
    response.stepResultsJson = JSON.stringify(result.stepResults ?? []);
    response.errorJson = result.error ? JSON.stringify(result.error) : "";
    response.metadataJson = JSON.stringify(result.metadata ?? {});
    response.completedStepOutputsJson = JSON.stringify(
      result.completedStepOutputs ?? [],
    );

    return response;
  }

  /**
   * Get workflow step result
   */
  async getWorkflowStepResult(
    request: GetWorkflowStepResultRequest,
  ): Promise<GetWorkflowStepResultResponseGrpc> {
    try {
      const meta = request.metaJson ? JSON.parse(request.metaJson) : undefined;

      const result = await this.statusService.getWorkflowStepResult({
        workflowInstanceId: request.workflowInstanceId,
        stepCode: request.stepCode,
        meta,
      });

      const response = new GetWorkflowStepResultResponseGrpc();
      response.workflowInstanceId = result.workflowInstanceId;
      response.workflowStatus = result.workflowStatus;
      response.stepJson = JSON.stringify(result.step);
      response.executionJson = JSON.stringify(result.execution);
      response.dataJson = JSON.stringify(result.data);
      response.errorJson = result.error
        ? JSON.stringify(result.error)
        : undefined;
      response.metadataJson = JSON.stringify(result.metadata);

      return response;
    } catch (error) {
      this.logger.error("Failed to get workflow step result", {
        workflowInstanceId: request.workflowInstanceId,
        stepCode: request.stepCode,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  private async handleExecutionError(
    error: unknown,
    stepInstanceId: string,
    stepCode: string,
    durationMs: number,
    retryCount: number,
  ): Promise<StepExecutionResponse> {
    const errorMessage: string =
      error instanceof Error ? error.message : String(error);
    const errorStack: string | undefined =
      error instanceof Error ? error.stack : undefined;

    this.logger.error(`💥 gRPC: Step execution failed: ${stepCode}`, {
      error: errorMessage,
      stack: errorStack,
      stepInstanceId,
      durationMs,
    });

    // Mark step as failed in database (only if stepInstanceId is valid)
    if (stepInstanceId) {
      try {
        await this.prisma.workflowStepInstance.update({
          where: { id: stepInstanceId },
          data: {
            stepStatus: "failed",
            errorMessage: errorMessage,
            completedAt: new Date(),
          },
        });
      } catch (updateError) {
        this.logger.error("Failed to update step instance status", {
          stepInstanceId,
          updateError:
            updateError instanceof Error
              ? updateError.message
              : String(updateError),
        });
      }
    }

    return this.createErrorResponse(
      "STEP_EXECUTION_ERROR",
      errorMessage,
      this.isRetryableError(error),
      durationMs,
      retryCount,
    );
  }

  /**
   * Create standardized error response
   */
  private createErrorResponse(
    code: string,
    message: string,
    retryable: boolean,
    durationMs: number,
    retryCount: number,
  ): StepExecutionResponse {
    const response = new StepExecutionResponse();
    response.success = false;

    const error = new StepExecutionError();
    error.code = code;
    error.message = message;
    error.retryable = retryable;
    response.error = error;

    const metadata = new StepExecutionMetadata();
    metadata.durationMs = durationMs;
    metadata.retryCount = retryCount;
    metadata.timestamp = new Date().toISOString();
    response.metadata = metadata;

    return response;
  }

  /**
   * Safe JSON parse with fallback
   */
  private safeJsonParse(jsonString: string, fallback: any): any {
    if (!jsonString || jsonString.trim() === "") {
      return fallback;
    }

    try {
      return JSON.parse(jsonString);
    } catch (error) {
      this.logger.warn("Failed to parse JSON, using fallback", {
        jsonString: jsonString?.substring(0, 100),
        error: error instanceof Error ? error.message : String(error),
      });
      return fallback;
    }
  }

  /**
   * Check if all steps are complete and update workflow status
   */
  private async checkWorkflowCompletion(
    workflowInstanceId: string,
  ): Promise<void> {
    const pendingCount: number = await this.prisma.workflowStepInstance.count({
      where: {
        workflowInstanceId,
        stepStatus: { in: ["pending", "running"] },
        isDeleted: false,
      },
    });

    if (pendingCount === 0) {
      const failedRequiredCount: number =
        await this.prisma.workflowStepInstance.count({
          where: {
            workflowInstanceId,
            stepStatus: "failed",
            step: { isOptional: false },
            isDeleted: false,
          },
        });

      const finalStatus: "failed" | "completed" =
        failedRequiredCount > 0 ? "failed" : "completed";

      await this.prisma.workflowInstance.update({
        where: { id: workflowInstanceId },
        data: {
          workflowStatus: "completed",
          completedAt: new Date(),
        },
      });

      this.logger.log(
        ` Workflow ${finalStatus.toUpperCase()}: ${workflowInstanceId}`,
      );
    }
  }

  /**
   * Determine if error should trigger a retry
   */
  private isRetryableError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    const retryableErrors: string[] = [
      "ECONNREFUSED",
      "ETIMEDOUT",
      "ENOTFOUND",
      "ECONNRESET",
      "EPIPE",
      "Network error",
      "Connection timeout",
      "Temporary failure",
      "Database connection",
      "Lock timeout",
    ];

    return retryableErrors.some(
      (errType: string) =>
        error.message.includes(errType) || error.name === errType,
    );
  }

  /**
   * Extract instanceKey from step outputData using custom path or default common keys
   */
  private extractInstanceKey(outputData: any, config?: any): string | null {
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

    const fallbackKey =
      outputData?.quoteResponse?.quoteId ||
      outputData?.proposalResponse?.proposalNumber ||
      outputData?.proposalResponse?.proposalNo ||
      outputData?.proposalResponse?.quoteId ||
      outputData?.quoteNumber ||
      outputData?.proposalNumber ||
      outputData?.proposalNo ||
      outputData?.collResponse?.proposalNumber ||
      outputData?.policyNumber ||
      outputData?.paymentId ||
      outputData?.orderId ||
      outputData?.paymentResponse?.paymentId ||
      outputData?.paymentResponse?.orderId ||
      outputData?.documentId ||
      outputData?.insurerQuoteId ||
      outputData?.proposalId ||
      outputData?.insurerProposalId ||
      outputData?.transactionId ||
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

    if (customPath && typeof customPath === "string" && customPath.includes(".")) {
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
