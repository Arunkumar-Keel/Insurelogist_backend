import { Controller, Logger, UseInterceptors } from "@nestjs/common";
import { GrpcMethod } from "@nestjs/microservices";
import { WorkflowOrchestratorService } from "./orchestrator.service";
import { WorkflowCompletionService } from "./workflow-completion.service";
import { WebhookHandlerService } from "./webhook.handler.service";
import { OrchestrationAuditInterceptor } from "../interceptor/orchestration-audit.interceptor";

@UseInterceptors(OrchestrationAuditInterceptor)
@Controller()
export class WorkflowOrchestratorGrpcController {
  private readonly logger = new Logger(WorkflowOrchestratorGrpcController.name);

  constructor(
    private readonly workflowOrchestratorService: WorkflowOrchestratorService,
    private readonly completionService: WorkflowCompletionService,
    private readonly webhookHandler: WebhookHandlerService,
  ) { }

  /**
   * Execute workflow orchestration via gRPC
   */
  @GrpcMethod("OrchestrationService", "WorkFlowOrchestrator")
  async workFlowOrchestrator(data: any) {
    try {
      this.logger.log("gRPC: Received workflow execution request", {
        workflowCode: data.workflowCode,
        insurerId: data.insurerId,
        entityTypeId: data.entityTypeId,
        entityId: data.entityId,
      });

      const request = {
        workflowCode: data.workflowCode,
        insurerId: data.insurerId,
        entityTypeId: data.entityTypeId,
        entityId: data.entityId,
        instanceKey: data.instanceKey,
        workFlowInPut: data.workFlowInPut ? JSON.parse(data.workFlowInPut) : {},
        metadata: data.metadata ? JSON.parse(data.metadata) : undefined,
      };

      const result =
        await this.workflowOrchestratorService.createExecuteWorkFlow(request);

      this.logger.log("gRPC: Workflow execution completed", {
        workflowInstanceId: result.data?.workflowInstanceId,
        success: result.success,
      });
      return {
        workflow: {
          workflowInstanceId: result.data?.workflowInstanceId || "",
          entityId: result.data?.entityId || data.entityId || "",
          success: result.success,
          outputData: JSON.stringify(result.data?.outputData || {}),
          error: result.data?.error
            ? {
              code: result.data.error.code,
              message: result.data.error.message,
            }
            : null,
          status: result.data?.status || "",
          mode: result.data?.mode || "",
          queuedSteps: result.data?.queuedSteps || 0,
          totalSteps: result.data?.totalSteps || 0,
          pollUrl: result.data?.pollUrl || "",
          stepCodes: result.data?.stepCodes || [],
          detailsMessage: result.data?.message || "",
        },
        success: result.success,
        message: result.message,
        error: null,
      };
    } catch (error) {
      this.logger.error("gRPC: Workflow execution failed", {
        workflowCode: data.workflowCode,
        error: error.message,
        stack: error.stack,
      });

      return {
        workflow: null,
        success: false,
        message: "Workflow execution failed",
        error: {
          code: error.error?.code || "WORKFLOW_EXECUTION_ERROR",
          message: error.message || error.error?.message,
        },
      };
    }
  }

  /**
   * Get workflow completion status
   */
  @GrpcMethod("OrchestrationService", "GetWorkflowCompletion")
  async getWorkflowCompletion(data: { workflowInstanceId: string }) {
    try {
      this.logger.debug("gRPC: Getting workflow completion", {
        workflowInstanceId: data.workflowInstanceId,
      });

      const result = await this.completionService.getWorkflowCompletionStatus(
        data.workflowInstanceId,
      );

      return {
        workflowInstanceId: result.workflowInstanceId,
        entityId: (result as any).entityId || null,
        status: result.status,
        isComplete: result.isComplete,
        progress: {
          total: result.progress.total,
          completed: result.progress.completed,
          failed: result.progress.failed,
          pending: result.progress.pending,
          running: result.progress.running,
          percentage: result.progress.percentage,
        },
        timing: {
          startedAt: result.timing.startedAt?.toISOString() || null,
          completedAt: result.timing.completedAt?.toISOString() || null,
          duration: result.timing.duration || 0,
          estimatedCompletion:
            result.timing.estimatedCompletion?.toISOString() || null,
        },
        steps: result.steps.map((step) => ({
          stepCode: step.stepCode,
          stepName: step.stepName,
          stepOrder: step.stepOrder,
          stepStatus: step.stepStatus,
          startedAt: step.startedAt?.toISOString() || null,
          completedAt: step.completedAt?.toISOString() || null,
          duration: step.duration || 0,
          hasError: step.hasError,
          errorMessage: step.errorMessage || null,
          outputData: step.outputData ? JSON.stringify(step.outputData) : null,
        })),
        nextAction: result.nextAction
          ? {
            type: result.nextAction.type,
            message: result.nextAction.message,
            pollAfterMs: result.nextAction.pollAfterMs || 0,
          }
          : null,
      };
    } catch (error) {
      this.logger.error("gRPC: Failed to get workflow completion", {
        workflowInstanceId: data.workflowInstanceId,
        error: error.message,
      });

      throw error;
    }
  }

  /**
   * Get linked Proposal and Payment details
   */
  @GrpcMethod("OrchestrationService", "GetProposalPaymentDetails")
  async getProposalPaymentDetails(data: {
    instanceId?: string;
    proposalInstanceId?: string;
    paymentInstanceId?: string;
    entityId?: string;
  }) {
    try {
      this.logger.debug("gRPC: Getting proposal and payment details", data);

      const result = await this.completionService.getProposalPaymentDetails(data);

      return {
        success: Boolean(result?.success),
        message: result?.message || "",
        dataJson: result?.data ? JSON.stringify(result.data) : "",
      };
    } catch (error) {
      this.logger.error("gRPC: Failed to get proposal and payment details", {
        data,
        error: error.message,
      });

      return {
        success: false,
        message: error.message || "Failed to retrieve proposal and payment details",
        dataJson: "",
      };
    }
  }

  /**
   * Get workflow summary
   */
  @GrpcMethod("OrchestrationService", "GetWorkflowSummary")
  async getWorkflowSummary(data: { workflowInstanceId: string }) {
    try {
      this.logger.debug("gRPC: Getting workflow summary", {
        workflowInstanceId: data.workflowInstanceId,
      });

      const result = await this.completionService.getWorkflowSummary(
        data.workflowInstanceId,
      );

      return {
        workflowInstanceId: result.workflowInstanceId,
        entityId: (result as any).entityId || null,
        status: result.status,
        isComplete: result.isComplete,
        completionPercentage: result.completionPercentage,
        totalSteps: result.totalSteps,
        completedSteps: result.completedSteps,
        failedSteps: result.failedSteps,
        pendingSteps: result.pendingSteps,
        runningSteps: result.runningSteps,
      };
    } catch (error) {
      this.logger.error("gRPC: Failed to get workflow summary", {
        workflowInstanceId: data.workflowInstanceId,
        error: error.message,
      });

      throw error;
    }
  }

  /**
   * Check if workflow is complete
   */
  @GrpcMethod("OrchestrationService", "IsWorkflowComplete")
  async isWorkflowComplete(data: { workflowInstanceId: string }) {
    try {
      this.logger.debug("gRPC: Checking if workflow is complete", {
        workflowInstanceId: data.workflowInstanceId,
      });

      const result =
        await this.completionService.checkAndUpdateWorkflowCompletion(
          data.workflowInstanceId,
        );

      return {
        workflowInstanceId: data.workflowInstanceId,
        isComplete: result.isComplete,
        status: result.status,
        progress: {
          total: result.totalSteps,
          completed: result.completedSteps,
          failed: result.failedSteps,
          pending: result.pendingSteps,
          running:
            result.totalSteps -
            result.completedSteps -
            result.failedSteps -
            result.pendingSteps,
          percentage:
            result.totalSteps > 0
              ? Math.round((result.completedSteps / result.totalSteps) * 100)
              : 0,
        },
      };
    } catch (error) {
      this.logger.error("gRPC: Failed to check workflow completion", {
        workflowInstanceId: data.workflowInstanceId,
        error: error.message,
      });

      throw error;
    }
  }

  /**
   * Retry failed workflow step via gRPC
   */
  @GrpcMethod("OrchestrationService", "RetryWorkflowStep")
  async retryWorkflowStep(data: {
    workflowInstanceId: string;
    stepCode: string;
    workFlowInPut?: string;
  }) {
    try {
      this.logger.log("gRPC: Retrying workflow step", {
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode,
      });

      const parsedInputData = data.workFlowInPut
        ? JSON.parse(data.workFlowInPut)
        : undefined;

      const result = await this.workflowOrchestratorService.retryWorkflowStep(
        data.workflowInstanceId,
        data.stepCode,
        parsedInputData,
      );

      return {
        success: result.success,
        result: {
          ...result.data,
          outputData: result.data?.outputData
            ? JSON.stringify(result.data.outputData)
            : null,
        },
      };
    } catch (error) {
      this.logger.error("gRPC: Failed to retry workflow step", {
        workflowInstanceId: data.workflowInstanceId,
        stepCode: data.stepCode,
        error: error.message,
      });

      return {
        success: false,
        error: {
          code: error.error?.code || "RETRY_STEP_ERROR",
          message: error.message || error.error?.message,
        },
      };
    }
  }

  /**
   * Handle Webhook Authentication via gRPC
   */
  @GrpcMethod("OrchestrationService", "HandleWebhookAuthentication")
  async handleWebhookAuthentication(data: any) {
    try {
      this.logger.log("gRPC: Received webhook authentication request", {
        insurerCode: data.insurerCode,
      });

      const payload = data.payload ? JSON.parse(data.payload) : {};
      const result = await this.webhookHandler.authenticateWebhook(
        data.insurerCode,
        payload,
      );

      return {
        success: result.success,
        message: result.message,
        data: result.data || "",
        error: result.error
          ? {
            code: result.error.code,
            message: result.error.message,
          }
          : null,
      };
    } catch (error) {
      this.logger.error("gRPC: Webhook authentication failed", {
        insurerCode: data.insurerCode,
        error: error.message,
      });

      return {
        success: false,
        message: "Webhook authentication failed",
        error: {
          code: "WEBHOOK_AUTH_ERROR",
          message: error.message,
        },
      };
    }
  }

  /**
   * Handle Webhook Callback via gRPC
   */
  @GrpcMethod("OrchestrationService", "HandleWebhookCallback")
  async handleWebhookCallback(data: any) {
    try {
      this.logger.log("gRPC: Received webhook callback request", {
        insurerCode: data.insurerCode,
        eventType: data.eventType,
      });

      const payload = data.payload ? JSON.parse(data.payload) : {};
      const result = await this.webhookHandler.handleWebhookCallback(
        data.insurerCode,
        payload,
        data.eventType,
      );

      return {
        success: result.success,
        message: result.message,
        data: result.data || "",
        error: result.error
          ? {
            code: result.error.code,
            message: result.error.message,
          }
          : null,
      };
    } catch (error) {
      this.logger.error("gRPC: Webhook callback failed", {
        insurerCode: data.insurerCode,
        error: error.message,
      });

      return {
        success: false,
        message: "Webhook callback failed",
        error: {
          code: "WEBHOOK_CALLBACK_ERROR",
          message: error.message,
        },
      };
    }
  }

  /**
   * Get GHI Domain details via gRPC
   */
  @GrpcMethod("OrchestrationService", "GetGhiDomain")
  async getGhiDomain(data: { productCode: string; domainName: string }) {
    try {
      this.logger.log("gRPC: Received GHI GetDomain request", {
        productCode: data.productCode,
        domainName: data.domainName,
      });

      const result = await this.workflowOrchestratorService.getGhiDomain(data);

      return {
        success: result.success,
        message: result.message,
        data: result.data || "",
        error: result.error
          ? {
            code: result.error.code,
            message: result.error.message,
          }
          : null,
      };
    } catch (error) {
      this.logger.error("gRPC: GHI GetDomain failed", {
        productCode: data.productCode,
        domainName: data.domainName,
        error: error.message,
      });

      return {
        success: false,
        message: "GHI GetDomain failed",
        error: {
          code: "GHI_GET_DOMAIN_ERROR",
          message: error.message,
        },
      };
    }
  }

  @GrpcMethod("OrchestrationService", "ListJourneyWorkflows")
  async listJourneyWorkflows(data: any) {
    try {
      this.logger.log("gRPC: Received ListJourneyWorkflows request", {
        entityId: data.entityId,
        userId: data.userId,
        page: data.page,
        limit: data.limit,
      });

      const result = await this.workflowOrchestratorService.listJourneyWorkflows({
        entityId: data.entityId,
        userId: data.userId,
        page: data.page,
        limit: data.limit,
        status: data.status,
        gProductId: data.gProductId,
      });

      return result;
    } catch (error) {
      this.logger.error("gRPC: ListJourneyWorkflows failed", { error: error.message });
      return {
        items: [],
        total: 0,
        page: Number(data.page) || 1,
        limit: Number(data.limit) || 10,
        success: false,
        message: error.message,
        error: {
          code: "LIST_JOURNEY_WORKFLOWS_ERROR",
          message: error.message,
        },
      };
    }
  }
}
