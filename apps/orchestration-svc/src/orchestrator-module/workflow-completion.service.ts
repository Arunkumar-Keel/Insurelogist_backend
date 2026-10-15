import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export interface WorkflowCompletionEvent {
  workflowInstanceId: string;
  workflowStatus: "completed" | "failed" | "cancelled";
  completedAt: Date;
  totalSteps: number;
  completedSteps: number;
  failedSteps: number;
  duration: number;
  contextData: Record<string, any>;
}

export interface StepCompletionEvent {
  workflowInstanceId: string;
  stepInstanceId: string;
  stepCode: string;
  stepStatus: "completed" | "failed";
  completedAt: Date;
  duration: number;
  outputData?: any;
  errorMessage?: string;
}

@Injectable()
export class WorkflowCompletionService {
  private readonly logger = new Logger(WorkflowCompletionService.name);

  constructor(private readonly prisma: PrismaService) { }

  /**
   * Check and update workflow completion status
   */
  async checkAndUpdateWorkflowCompletion(workflowInstanceId: string): Promise<{
    isComplete: boolean;
    status: "running" | "completed" | "failed" | "cancelled";
    completedSteps: number;
    totalSteps: number;
    failedSteps: number;
    pendingSteps: number;
  }> {
    this.logger.debug("Checking workflow completion", { workflowInstanceId });

    // Get workflow instance with all step instances
    const workflowInstance = await this.prisma.workflowInstance.findUnique({
      where: { id: workflowInstanceId },
      include: {
        workflowDefinition: {
          select: {
            code: true,
          },
        },
        stepInstances: {
          where: { isDeleted: false },
          include: {
            step: {
              select: {
                isOptional: true,
                stepCode: true,
              },
            },
          },
        },
      },
    });

    if (!workflowInstance) {
      throw new Error(`Workflow instance not found: ${workflowInstanceId}`);
    }

    const totalSteps = workflowInstance.stepInstances.length;
    const completedSteps = workflowInstance.stepInstances.filter(
      (s) => s.stepStatus === "completed",
    ).length;
    const failedSteps = workflowInstance.stepInstances.filter(
      (s) => s.stepStatus === "failed",
    ).length;
    const pendingSteps = workflowInstance.stepInstances.filter(
      (s) => s.stepStatus === "pending" || s.stepStatus === "running",
    ).length;

    // Check if workflow is complete
    const isComplete = pendingSteps === 0;

    if (isComplete && (workflowInstance.workflowStatus === "running" || workflowInstance.workflowStatus === "processing")) {
      // Determine final status
      const failedRequiredSteps = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "failed" && !s.step.isOptional,
      ).length;

      const finalStatus: "completed" | "failed" =
        failedRequiredSteps > 0 ? "failed" : "completed";

      // Resolve latest instanceKey from completed step instances if available
      const wfCode = workflowInstance.workflowDefinition?.code || '';
      const isPolicyWf = wfCode.includes('POLICY') || wfCode.includes('DOCUMENT');

      let candidateSteps = workflowInstance.stepInstances?.filter((s) => s.instanceKey);
      if (isPolicyWf && candidateSteps?.length) {
        // Prioritize actual policy numbers over payment or proposal/quote IDs
        const policySteps = candidateSteps.filter((s) => {
          const k = String(s.instanceKey).trim();
          return k && !k.startsWith('PY') && !k.startsWith('Q0') && !k.startsWith('PR');
        });
        if (policySteps.length > 0) {
          candidateSteps = policySteps;
        }
      }

      const stepWithKey = candidateSteps
        ?.sort(
          (a, b) =>
            (b.completedAt?.getTime() || 0) - (a.completedAt?.getTime() || 0),
        )[0];
      const resolvedInstanceKey =
        stepWithKey?.instanceKey || workflowInstance.instanceKey || undefined;

      // Update workflow instance
      await this.prisma.workflowInstance.update({
        where: { id: workflowInstanceId },
        data: {
          workflowStatus: "completed",
          completedAt: new Date(),
          ...(resolvedInstanceKey
            ? { instanceKey: String(resolvedInstanceKey) }
            : {}),
        },
      });

      this.logger.log(
        `🏁 Workflow ${finalStatus.toUpperCase()}: ${workflowInstanceId}`,
        {
          totalSteps,
          completedSteps,
          failedSteps,
          duration: workflowInstance.startedAt
            ? Date.now() - workflowInstance.startedAt.getTime()
            : 0,
        },
      );

      // Emit workflow completion event
      const completionEvent: WorkflowCompletionEvent = {
        workflowInstanceId,
        workflowStatus: finalStatus,
        completedAt: new Date(),
        totalSteps,
        completedSteps,
        failedSteps,
        duration: workflowInstance.startedAt
          ? Date.now() - workflowInstance.startedAt.getTime()
          : 0,
        contextData: workflowInstance.contextData as Record<string, any>,
      };

      return {
        isComplete: true,
        status: finalStatus,
        completedSteps,
        totalSteps,
        failedSteps,
        pendingSteps: 0,
      };
    }

    return {
      isComplete: false,
      status: workflowInstance.workflowStatus as any,
      completedSteps,
      totalSteps,
      failedSteps,
      pendingSteps,
    };
  }

  /**
   * Emit step completion event
   */
  async emitStepCompletion(
    workflowInstanceId: string,
    stepInstanceId: string,
  ): Promise<void> {
    const stepInstance = await this.prisma.workflowStepInstance.findUnique({
      where: { id: stepInstanceId },
      include: {
        step: {
          select: {
            stepCode: true,
          },
        },
      },
    });

    if (!stepInstance) {
      this.logger.warn("Step instance not found for completion event", {
        stepInstanceId,
      });
      return;
    }

    const event: StepCompletionEvent = {
      workflowInstanceId,
      stepInstanceId,
      stepCode: stepInstance.step.stepCode,
      stepStatus: stepInstance.stepStatus as "completed" | "failed",
      completedAt: stepInstance.completedAt || new Date(),
      duration:
        stepInstance.completedAt && stepInstance.startedAt
          ? stepInstance.completedAt.getTime() -
          stepInstance.startedAt.getTime()
          : 0,
      outputData: stepInstance.outputData,
      errorMessage: stepInstance.errorMessage || "",
    };
  }

  /**
   * Get workflow completion status (for polling)
   */
  async getWorkflowCompletionStatus(workflowInstanceId: string): Promise<{
    workflowInstanceId: string;
    status: string;
    isComplete: boolean;
    progress: {
      total: number;
      completed: number;
      failed: number;
      pending: number;
      running: number;
      percentage: number;
    };
    timing: {
      startedAt: Date | null;
      completedAt: Date | null;
      duration: number | null;
      estimatedCompletion: Date | null;
    };
    steps: Array<{
      stepCode: string;
      stepName: string;
      stepOrder: number;
      stepStatus: string;
      startedAt: Date | null;
      completedAt: Date | null;
      duration: number | null;
      hasError: boolean;
      errorMessage: string | null;
      outputData?: any;
    }>;
    nextAction?: {
      type: "poll" | "complete" | "error";
      message: string;
      pollAfterMs?: number;
    };
  }> {
    try {
      this.logger.debug("Getting workflow completion status", {
        workflowInstanceId,
      });

      // Validate input
      if (!workflowInstanceId || workflowInstanceId.trim() === "") {
        throw new Error("Workflow instance ID is required");
      }

      const workflowInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstanceId },
        include: {
          stepInstances: {
            where: { isDeleted: false },
            include: {
              step: {
                select: {
                  stepCode: true,
                  stepName: true,
                  stepOrder: true,
                },
              },
            },
            orderBy: {
              step: {
                stepOrder: "asc",
              },
            },
          },
        },
      });

      if (!workflowInstance) {
        this.logger.error("Workflow instance not found", {
          workflowInstanceId,
        });
        throw new Error(`Workflow instance not found: ${workflowInstanceId}`);
      }

      const total = workflowInstance.stepInstances.length;
      const completed = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "completed",
      ).length;
      const failed = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "failed",
      ).length;
      const pending = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "pending",
      ).length;
      const running = workflowInstance.stepInstances.filter(
        (s) => s.stepStatus === "running",
      ).length;
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

      const duration =
        workflowInstance.completedAt && workflowInstance.startedAt
          ? workflowInstance.completedAt.getTime() -
          workflowInstance.startedAt.getTime()
          : workflowInstance.startedAt
            ? Date.now() - workflowInstance.startedAt.getTime()
            : null;

      // Calculate estimated completion
      let estimatedCompletion: Date | null = null;
      if (pending > 0 && completed > 0 && workflowInstance.startedAt) {
        const elapsedMs = Date.now() - workflowInstance.startedAt.getTime();
        const avgTimePerStep = elapsedMs / completed;
        const estimatedRemainingMs = avgTimePerStep * (pending + running);
        estimatedCompletion = new Date(Date.now() + estimatedRemainingMs);
      }

      const steps = workflowInstance.stepInstances.map((si) => ({
        stepCode: si.step.stepCode,
        stepName: si.step.stepName,
        stepOrder: si.step.stepOrder,
        stepStatus: si.stepStatus,
        instanceKey: (si as any).instanceKey ?? null,
        startedAt: si.startedAt,
        completedAt: si.completedAt,
        duration:
          si.completedAt && si.startedAt
            ? si.completedAt.getTime() - si.startedAt.getTime()
            : null,
        hasError: !!si.errorMessage,
        errorMessage: si.errorMessage,
        outputData: si.outputData, // ✅ Include actual quote/result data
      }));

      // Determine next action
      let nextAction: any;
      const isComplete = pending === 0 && running === 0;

      if (isComplete) {
        if (workflowInstance.workflowStatus === "completed") {
          nextAction = {
            type: "complete",
            message: "Workflow completed successfully",
          };
        } else if (workflowInstance.workflowStatus === "failed") {
          nextAction = {
            type: "error",
            message: "Workflow failed - check step errors",
          };
        }
      } else {
        nextAction = {
          type: "poll",
          message: `${pending + running} step(s) still processing - continue polling`,
          pollAfterMs: 2000, // Poll every 2 seconds
        };
      }

      this.logger.debug("Workflow completion status retrieved", {
        workflowInstanceId,
        isComplete,
        percentage,
        status: workflowInstance.workflowStatus,
      });

      return {
        workflowInstanceId,
        status: workflowInstance.workflowStatus,
        isComplete,
        progress: {
          total,
          completed,
          failed,
          pending,
          running,
          percentage,
        },
        timing: {
          startedAt: workflowInstance.startedAt,
          completedAt: workflowInstance.completedAt,
          duration,
          estimatedCompletion,
        },
        steps,
        nextAction,
      };
    } catch (error) {
      this.logger.error("Failed to get workflow completion status", {
        workflowInstanceId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });

      // ✅ Re-throw with context
      throw error;
    }
  }
  /**
   * Wait for workflow completion (with timeout)
   */
  async waitForWorkflowCompletion(
    workflowInstanceId: string,
    timeoutMs: number = 300000, // 5 minutes default
    pollIntervalMs: number = 1000, // 1 second default
  ): Promise<{
    completed: boolean;
    status: string;
    timedOut: boolean;
    result?: any;
  }> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeoutMs) {
      const status =
        await this.checkAndUpdateWorkflowCompletion(workflowInstanceId);

      if (status.isComplete) {
        const finalResult =
          await this.getWorkflowCompletionStatus(workflowInstanceId);

        return {
          completed: true,
          status: status.status,
          timedOut: false,
          result: finalResult,
        };
      }

      // Wait before next poll
      await this.sleep(pollIntervalMs);
    }

    // Timeout reached
    this.logger.warn("Workflow completion wait timed out", {
      workflowInstanceId,
      timeoutMs,
    });

    return {
      completed: false,
      status: "timeout",
      timedOut: true,
    };
  }

  /**
   * Get workflow summary (quick status check)
   */
  async getWorkflowSummary(workflowInstanceId: string): Promise<{
    workflowInstanceId: string;
    status: string;
    isComplete: boolean;
    completionPercentage: number;
    totalSteps: number;
    completedSteps: number;
    failedSteps: number;
    pendingSteps: number;
    runningSteps: number;
  }> {
    const result =
      await this.checkAndUpdateWorkflowCompletion(workflowInstanceId);

    return {
      workflowInstanceId,
      status: result.status,
      isComplete: result.isComplete,
      completionPercentage:
        result.totalSteps > 0
          ? Math.round((result.completedSteps / result.totalSteps) * 100)
          : 0,
      totalSteps: result.totalSteps,
      completedSteps: result.completedSteps,
      failedSteps: result.failedSteps,
      pendingSteps: result.pendingSteps,
      runningSteps:
        result.totalSteps -
        result.completedSteps -
        result.failedSteps -
        result.pendingSteps,
    };
  }

  /**
   * Sleep utility
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
