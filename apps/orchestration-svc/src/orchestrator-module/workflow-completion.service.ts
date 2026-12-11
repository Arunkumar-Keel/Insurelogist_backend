import { Injectable, Logger, Optional } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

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

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly grpcValidator?: DynamicGrpcValidationService,
  ) { }

  /**
   * Dynamically resolve any UUID key from GeneralKeyValueStore via gRPC masters microservice
   */
  private async resolveGeneralKeyValue(id?: string): Promise<string | null> {
    if (!id || typeof id !== "string") {
      return null;
    }
    const trimmed = id.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(trimmed)) {
      return trimmed;
    }
    if (!this.grpcValidator) return null;
    try {
      const res = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: trimmed },
        "generalKeyValueStore",
        { returnData: true },
      );
      return res?.keyName || res?.name || res?.code || res?.generalKeyValueStore?.keyName || null;
    } catch {
      return null;
    }
  }

  /**
   * Dynamically resolve Insurer name and logo from masters / apiEngine microservice via gRPC
   */
  private async resolveInsurerFromMaster(id?: string): Promise<{ name: string; logo: string } | null> {
    if (!id || typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(id)) {
      return null;
    }
    if (!this.grpcValidator) return null;

    try {
      let gInsurerId: string = id;
      try {
        const regRes = await this.grpcValidator.verify(
          "api_engine",
          "GetInsurerRegistry",
          { id },
          "insurerRegistry",
          { returnData: true },
        );
        const actualRegistry = regRes?.insurer_registry || regRes?.insurerRegistry || regRes;
        if (actualRegistry?.gInsurerId) {
          gInsurerId = actualRegistry.gInsurerId;
        }
      } catch {
        // id was already gInsurerId
      }

      const insRes = await this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer",
        { returnData: true },
      );

      const actualInsurer = insRes?.insurer || insRes;
      if (actualInsurer?.companyName) {
        let logo = actualInsurer.logo || "";
        if (logo) {
          if (/^https?:\/\//i.test(logo)) {
            if (!logo.includes("/master-management/insurer/")) {
              logo = `${logo.replace(/\/+$/, "").replace(/\/[^/]*$/, "")}/master-management/insurer/${logo.split("/").pop()}`;
            }
          } else {
            const bucket = process.env.AWS_S3_BUCKET || "developerkeelis";
            const region = process.env.AWS_REGION || "ap-south-1";
            const cdnUrl = process.env.AWS_CLOUDFRONT_URL?.replace(/\/+$/, "");
            const baseUrl = cdnUrl || `https://${bucket}.s3.${region}.amazonaws.com`;
            const clean = logo.replace(/^\/+/, "");
            const path = clean.includes("master-management/insurer") ? clean : `master-management/insurer/${clean}`;
            logo = `${baseUrl}/${path}`;
          }
        }
        return {
          name: actualInsurer.companyName,
          logo,
        };
      }
    } catch {
      // ignore
    }
    return null;
  }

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
      this.logger.debug("Workflow completion event", completionEvent);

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
    this.logger.debug("Step completion event", event);
  }

  /**
   * Get workflow completion status (for polling)
   */
  async getWorkflowCompletionStatus(workflowInstanceId: string): Promise<{
    workflowInstanceId: string;
    entityId?: string | null;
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

      let resolvedEntityId = workflowInstance.entityId || null;
      if (!resolvedEntityId) {
        const ctx =
          typeof workflowInstance?.contextData === "string"
            ? (() => {
                try {
                  return JSON.parse(workflowInstance.contextData);
                } catch {
                  return {};
                }
              })()
            : workflowInstance?.contextData || {};
        resolvedEntityId =
          ctx?.entityId ||
          ctx?.workFlowInPut?.entityId ||
          ctx?.journeyId ||
          null;
      }
      if (!resolvedEntityId && Array.isArray(workflowInstance.stepInstances)) {
        for (const si of workflowInstance.stepInstances) {
          if (si?.outputData) {
            const out =
              typeof si.outputData === "string"
                ? (() => {
                    try {
                      return JSON.parse(si.outputData);
                    } catch {
                      return null;
                    }
                  })()
                : si.outputData;
            if (out?.entityId || out?.journeyId) {
              resolvedEntityId = out.entityId || out.journeyId;
              break;
            }
          }
        }
      }

      return {
        workflowInstanceId,
        entityId: resolvedEntityId,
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

  /**
   * Fetch linked Proposal and Payment workflow instances and return combined card data
   */
  async getProposalPaymentDetails(params: {
    instanceId?: string;
    proposalInstanceId?: string;
    paymentInstanceId?: string;
    entityId?: string;
  }): Promise<{ success: boolean; message?: string; data?: any }> {
    try {
      let proposalInstance: any = null;
      let paymentInstance: any = null;
      let resolvedEntityId = params.entityId || null;

      const wfDefSelect = {
        select: {
          id: true,
          code: true,
          name: true,
          iRegistryId: true,
          gProductId: true,
          gSubProductId: true,
        },
      };

      // 1. Direct fetch if explicit IDs provided
      if (params.proposalInstanceId) {
        proposalInstance = await this.prisma.workflowInstance.findUnique({
          where: { id: params.proposalInstanceId },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
        if (proposalInstance?.entityId) resolvedEntityId = proposalInstance.entityId;
      }

      if (params.paymentInstanceId) {
        paymentInstance = await this.prisma.workflowInstance.findUnique({
          where: { id: params.paymentInstanceId },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
        if (paymentInstance?.entityId && !resolvedEntityId) resolvedEntityId = paymentInstance.entityId;
      }

      // 2. If generic instanceId is provided and either is missing
      if (params.instanceId && (!proposalInstance || !paymentInstance)) {
        const directInstance = await this.prisma.workflowInstance.findUnique({
          where: { id: params.instanceId },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });

        if (directInstance) {
          if (directInstance.entityId) resolvedEntityId = directInstance.entityId;
          const code = directInstance.workflowDefinition?.code || "";
          if (code.includes("PROP")) {
            proposalInstance = directInstance;
          } else if (code.includes("PYMT") || code.includes("PAYMENT")) {
            paymentInstance = directInstance;
          }
        } else if (!resolvedEntityId) {
          resolvedEntityId = params.instanceId;
        }
      }

      // 3. Extract candidate entity IDs and keys across instances & parsed contexts
      const candidateEntityIds = [
        resolvedEntityId,
        paymentInstance?.entityId,
        proposalInstance?.entityId,
      ].filter(Boolean) as string[];

      const candidateKeys = [
        paymentInstance?.instanceKey,
        proposalInstance?.instanceKey,
      ].filter(Boolean) as string[];

      const initialCtx = paymentInstance?.contextData || proposalInstance?.contextData;
      if (initialCtx) {
        try {
          const parsed = typeof initialCtx === "string" ? JSON.parse(initialCtx) : initialCtx;
          const inp = parsed.workFlowInPut || parsed.input || parsed || {};
          if (inp.entityId) candidateEntityIds.push(inp.entityId);
          if (inp.quoteId) candidateKeys.push(inp.quoteId);
          if (inp.proposalId) candidateKeys.push(inp.proposalId);
          if (inp.applicationNumber) candidateKeys.push(inp.applicationNumber);
        } catch {
          // ignore
        }
      }

      const uniqueEntityIds = [
        ...new Set(candidateEntityIds.map((v) => String(v).trim()).filter(Boolean)),
      ];
      const uniqueKeys = [
        ...new Set(candidateKeys.map((v) => String(v).trim()).filter(Boolean)),
      ];

      // 4. Find missing proposal instance
      if (!proposalInstance && (uniqueEntityIds.length > 0 || uniqueKeys.length > 0)) {
        proposalInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              ...uniqueEntityIds.map((eid) => ({ entityId: eid })),
              ...uniqueKeys.map((k) => ({ instanceKey: k })),
            ],
            workflowDefinition: { code: { contains: "PROP" } },
            isDeleted: false,
          },
          orderBy: { createdAt: "desc" },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
      }

      // Fallback: If still no proposal instance, check any non-payment workflow for entity
      if (!proposalInstance && uniqueEntityIds.length > 0) {
        proposalInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            entityId: { in: uniqueEntityIds },
            id: { not: paymentInstance?.id },
            isDeleted: false,
          },
          orderBy: { createdAt: "desc" },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
      }

      // 5. Find missing payment instance
      if (!paymentInstance && (uniqueEntityIds.length > 0 || uniqueKeys.length > 0)) {
        paymentInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              ...uniqueEntityIds.map((eid) => ({ entityId: eid })),
              ...uniqueKeys.map((k) => ({ instanceKey: k })),
            ],
            workflowDefinition: { code: { contains: "PYMT" } },
            isDeleted: false,
          },
          orderBy: { createdAt: "desc" },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
      }

      // 6. Find linked KYC instance (contains rich proposer data for health & motor)
      let kycInstance: any = null;
      if (uniqueEntityIds.length > 0 || uniqueKeys.length > 0) {
        kycInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              ...uniqueEntityIds.map((eid) => ({ entityId: eid })),
              ...uniqueKeys.map((k) => ({ instanceKey: k })),
            ],
            workflowDefinition: { code: { contains: "KYC" } },
            isDeleted: false,
          },
          orderBy: { createdAt: "desc" },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
      }

      // 7. Find linked Quote instance (contains members array, quotes, plan details)
      let quoteInstance: any = null;
      if (uniqueEntityIds.length > 0 || uniqueKeys.length > 0) {
        quoteInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              ...uniqueEntityIds.map((eid) => ({ entityId: eid })),
              ...uniqueKeys.map((k) => ({ instanceKey: k })),
            ],
            workflowDefinition: { code: { contains: "QUOTE" } },
            isDeleted: false,
          },
          orderBy: { createdAt: "desc" },
          include: {
            workflowDefinition: wfDefSelect,
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
      }

      if (!proposalInstance && !paymentInstance && !quoteInstance && !kycInstance) {
        return {
          success: false,
          message: "No workflow instance found for the provided identifier",
        };
      }

      if (!resolvedEntityId) {
        resolvedEntityId =
          proposalInstance?.entityId ||
          paymentInstance?.entityId ||
          kycInstance?.entityId ||
          quoteInstance?.entityId ||
          params.instanceId ||
          null;
      }

      // 8. Cascaded parse of contextData: quote -> kyc -> proposal -> payment
      const parseCtx = (raw: any): any => {
        if (!raw) return {};
        try {
          const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
          return parsed.workFlowInPut || parsed.input || parsed || {};
        } catch {
          return {};
        }
      };

      const quoteInput = parseCtx(quoteInstance?.contextData);
      const kycInput = parseCtx(kycInstance?.contextData);
      const proposalInput = parseCtx(proposalInstance?.contextData);
      const paymentInput = parseCtx(paymentInstance?.contextData);

      const mergeNonEmpty = (target: any, source: any) => {
        for (const [k, v] of Object.entries(source || {})) {
          if (v !== undefined && v !== null && v !== "") {
            target[k] = v;
          }
        }
      };

      const wfInput: any = {};
      mergeNonEmpty(wfInput, quoteInput);
      mergeNonEmpty(wfInput, kycInput);
      mergeNonEmpty(wfInput, proposalInput);
      mergeNonEmpty(wfInput, paymentInput);

      // Extract members array: try payment -> proposal -> kyc -> quote
      let rawMembers: any[] = [];
      if (Array.isArray(wfInput.members) && wfInput.members.length > 0) {
        rawMembers = wfInput.members;
      } else if (Array.isArray(wfInput.quoteMembers) && wfInput.quoteMembers.length > 0) {
        rawMembers = wfInput.quoteMembers;
      } else if (Array.isArray(quoteInput.members) && quoteInput.members.length > 0) {
        rawMembers = quoteInput.members;
      } else if (Array.isArray(quoteInput.quoteMembers) && quoteInput.quoteMembers.length > 0) {
        rawMembers = quoteInput.quoteMembers;
      }

      // 9. Extract Step Outputs FIRST
      const proposalStepOutputs: Record<string, any> = {};
      for (const s of proposalInstance?.stepInstances || []) {
        if (s.step?.stepCode) {
          proposalStepOutputs[s.step.stepCode] = s.outputData;
        }
      }

      const proposalStepEntries = Object.entries(proposalStepOutputs);
      const mainProposalStep =
        proposalStepOutputs["SBI_ALPHA_SELECT_PROPOSAL_API_CALL"] ||
        proposalStepOutputs["SBI_HEALTH_PROPOSAL_API_CALL"] ||
        proposalStepOutputs["GALAXY_HEALTH_INSURANCE_PROPOSAL_API_CALL"] ||
        proposalStepOutputs["NIVABUPA_PROPOSAL_RECORD"] ||
        proposalStepOutputs["CHOLA_PROPOSAL"] ||
        proposalStepOutputs["GODIGIT_PROPOSAL"] ||
        proposalStepOutputs["RS_UPDATE_VEHICLE_DETAILS"] ||
        proposalStepOutputs["UPDATE_PROPOSAL_RECORD"] ||
        proposalStepOutputs["PROPOSAL_STEP"] ||
        proposalStepEntries.find(([k]) => k.includes("PROPOSAL") && !k.startsWith("PREP_"))?.[1] ||
        proposalStepEntries.find(([k]) => !k.startsWith("PREP_"))?.[1] ||
        Object.values(proposalStepOutputs)[0] ||
        {};

      const paymentStepOutputs: Record<string, any> = {};
      for (const s of paymentInstance?.stepInstances || []) {
        if (s.step?.stepCode) {
          paymentStepOutputs[s.step.stepCode] = s.outputData;
        }
      }

      const paymentStepEntries = Object.entries(paymentStepOutputs);
      const mainPaymentStep =
        paymentStepOutputs["GHI_CREATE_ORDER"] ||
        paymentStepOutputs["SBI_CREATE_RAZORPAY_ORDER"] ||
        paymentStepOutputs["SBI_RAZORPAY_CREATE_ORDER"] ||
        paymentStepOutputs["NIVABUPA_PAYMENT_API_CALL"] ||
        paymentStepOutputs["SBI_HEALTH_PAYMENT_URL_API_CALL"] ||
        paymentStepOutputs["CHOLA_PAYMENT_URL"] ||
        paymentStepOutputs["NATIONAL_PAYMENT_URL"] ||
        paymentStepOutputs["GODIGIT_PAYMENT_URL"] ||
        paymentStepOutputs["LIBERTY_PAYMENT_FORM_GEN"] ||
        paymentStepOutputs["RS_PAYMENT_FORM_GEN"] ||
        paymentStepOutputs["FG_PAYMENT_FORM_GEN"] ||
        paymentStepOutputs["PAYMENT_STEP"] ||
        paymentStepEntries.find(([k]) => (k.includes("PYMT") || k.includes("PAYMENT") || k.includes("ORDER")) && !k.startsWith("PREP_"))?.[1] ||
        paymentStepEntries.find(([k]) => !k.startsWith("PREP_"))?.[1] ||
        Object.values(paymentStepOutputs)[0] ||
        {};

      const riskDetails = mainProposalStep.riskDetails || {};
      const policyDetails = mainProposalStep.policyDetails || {};
      const premiumObj = mainProposalStep.premium || {};

      // 10. Detect Line of Business (Health vs Motor) with Motor safety guarantees
      const wfCode =
        proposalInstance?.workflowDefinition?.code ||
        paymentInstance?.workflowDefinition?.code ||
        quoteInstance?.workflowDefinition?.code ||
        kycInstance?.workflowDefinition?.code ||
        "";

      const hasVehicleInfo = Boolean(
        riskDetails.registrationNo ||
        wfInput.registrationNo ||
        wfInput.reg_no ||
        wfInput.registrationNumber ||
        wfInput.vehicleMake ||
        wfInput.vehicleModel ||
        wfInput.chassisNo ||
        wfInput.chassisNumber
      );

      const isMotor =
        wfCode.includes("MOTOR") ||
        wfInput?.lob === "MOTOR" ||
        wfInput?.lineOfBusiness === "MOTOR" ||
        hasVehicleInfo;

      const isHealth =
        !isMotor &&
        (wfCode.includes("HLTH") ||
          wfCode.includes("HEALTH") ||
          wfInput?.lob === "HEALTH" ||
          wfInput?.lineOfBusiness === "HEALTH" ||
          rawMembers.length > 0 ||
          Boolean(wfInput.sumInsured || wfInput.confirmedSumInsured || wfInput.planType));

      // 11. Proposal identifiers and pricing
      const proposalNumber =
        wfInput.proposalId ||
        wfInput.proposalNo ||
        wfInput.applicationNumber ||
        wfInput.applicationNo ||
        mainProposalStep.proposalNo ||
        mainProposalStep.proposalNumber ||
        mainProposalStep.applicationNo ||
        mainProposalStep.instanceKey ||
        paymentInstance?.instanceKey ||
        "";

      const quoteNumber =
        wfInput.quoteId ||
        wfInput.quoteNumber ||
        mainProposalStep.quoteNo ||
        mainProposalStep.quoteId ||
        mainProposalStep.quoteResponse?.quoteId ||
        proposalNumber ||
        "";

      const totalPayable =
        Number(mainPaymentStep.premium) ||
        Number(mainPaymentStep.totalPremium) ||
        Number(mainPaymentStep.amount) ||
        Number(typeof premiumObj === "number" ? premiumObj : premiumObj?.totalPremium) ||
        Number(mainProposalStep.totalPremium) ||
        Number(mainProposalStep.grossPremium) ||
        Number(mainProposalStep.premium) ||
        Number(wfInput.totalPremium) ||
        Number(wfInput.grossPremium) ||
        0;

      const formattedTotalPayable = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(totalPayable);

      // 12. DYNAMIC Insurer Name & Logo Resolution via Master Tables
      let insurerName = "";
      let insurerLogo = "";

      const candidateInsurerIds = [
        proposalInstance?.iRegistryId,
        paymentInstance?.iRegistryId,
        quoteInstance?.iRegistryId,
        kycInstance?.iRegistryId,
        proposalInstance?.workflowDefinition?.iRegistryId,
        paymentInstance?.workflowDefinition?.iRegistryId,
        quoteInstance?.workflowDefinition?.iRegistryId,
        kycInstance?.workflowDefinition?.iRegistryId,
        wfInput.iRegistryId,
        wfInput.gInsurerId,
        wfInput.insurerId,
        mainProposalStep.gInsurerId,
        mainProposalStep.iRegistryId,
        mainPaymentStep.gInsurerId,
        mainPaymentStep.iRegistryId,
      ].filter(Boolean) as string[];

      for (const cand of candidateInsurerIds) {
        const resolved = await this.resolveInsurerFromMaster(cand);
        if (resolved?.name) {
          insurerName = resolved.name;
          insurerLogo = resolved.logo || "";
          break;
        }
      }

      // Direct text fallback if not a raw UUID or generic placeholder
      if (!insurerName) {
        const textInsurer =
          mainProposalStep.insurerName ||
          mainPaymentStep.insurerName ||
          wfInput.insurerName ||
          wfInput.selectedInsurer?.companyName ||
          wfInput.selectedInsurer?.insurerName ||
          wfInput.selectedInsurer?.name ||
          wfInput.insurer?.companyName ||
          wfInput.insurer?.insurerName ||
          wfInput.insurer?.name ||
          "";

        if (
          textInsurer &&
          !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(textInsurer) &&
          textInsurer !== "Health Insurance Provider" &&
          textInsurer !== "Insurance Provider"
        ) {
          insurerName = textInsurer;
        }
      }

      // Step code / Workflow code recognition fallback
      if (!insurerName) {
        const allSteps = [
          ...(proposalInstance?.stepInstances || []),
          ...(paymentInstance?.stepInstances || []),
          ...(quoteInstance?.stepInstances || []),
          ...(kycInstance?.stepInstances || []),
        ];
        for (const s of allSteps) {
          const code = (s.step?.stepCode || "").toUpperCase();
          if (code.includes("SBI") || code.includes("SBIG")) {
            insurerName = "SBI General Insurance Company Limited";
            break;
          } else if (code.includes("GHI") || code.includes("GALAXY")) {
            insurerName = "Galaxy Health Insurance";
            break;
          } else if (code.includes("NIVA")) {
            insurerName = "Niva Bupa Health Insurance Company Limited";
            break;
          } else if (code.includes("CHOLA")) {
            insurerName = isHealth ? "Cholamandalam Health Insurance" : "Cholamandalam MS General Insurance Company Limited";
            if (!insurerLogo) insurerLogo = "chola_logo_1777372391620.png";
            break;
          } else if (code.includes("DIGIT")) {
            insurerName = "Go Digit General Insurance Company Limited";
            if (!insurerLogo) insurerLogo = "digit_1777372351203.png";
            break;
          } else if (code.includes("STAR")) {
            insurerName = "Star Health and Allied Insurance Company Ltd.";
            break;
          } else if (code.includes("CARE")) {
            insurerName = "Care Health Insurance Company";
            break;
          } else if (code.includes("RS") || code.includes("ROYAL") || code.includes("SUNDARAM")) {
            insurerName = "Royal Sundaram General Insurance";
            break;
          }
        }
      }

      if (!insurerName) {
        if (proposalNumber && String(proposalNumber).startsWith("17942")) {
          insurerName = "SBI General Insurance Company Limited";
        } else if (mainPaymentStep.gInsurerId === "afb2381a-e8bb-4e2d-9fb0-c46729fac01a" || wfInput.insurerCode === "RS") {
          insurerName = "Royal Sundaram General Insurance";
        } else if (isHealth) {
          insurerName = "Health Insurance Provider";
        } else {
          insurerName = mainPaymentStep.gInsurerId ? "Cholamandalam MS General Insurance" : "Insurance Provider";
        }
      }

      if (insurerLogo) {
        if (/^https?:\/\//i.test(insurerLogo)) {
          if (!insurerLogo.includes("/master-management/insurer/")) {
            insurerLogo = `${insurerLogo.replace(/\/+$/, "").replace(/\/[^/]*$/, "")}/master-management/insurer/${insurerLogo.split("/").pop()}`;
          }
        } else {
          const bucket = process.env.AWS_S3_BUCKET || "developerkeelis";
          const region = process.env.AWS_REGION || "ap-south-1";
          const cdnUrl = process.env.AWS_CLOUDFRONT_URL?.replace(/\/+$/, "");
          const baseUrl = cdnUrl || `https://${bucket}.s3.${region}.amazonaws.com`;
          const clean = insurerLogo.replace(/^\/+/, "");
          const path = clean.includes("master-management/insurer") ? clean : `master-management/insurer/${clean}`;
          insurerLogo = `${baseUrl}/${path}`;
        }
      }

      // Changes made for Liberty: strip time component from all displayed date fields
      const formatDateOnly = (d: any, targetFormat = "DD/MM/YYYY"): string => {
        if (!d) return "";
        const str = String(d).trim();
        if (!str) return "";

        const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
        if (slashMatch) {
          const dd = slashMatch[1].padStart(2, "0");
          const mm = slashMatch[2].padStart(2, "0");
          const yyyy = slashMatch[3];
          return targetFormat === "YYYY-MM-DD" ? `${yyyy}-${mm}-${dd}` : `${dd}/${mm}/${yyyy}`;
        }

        const dashMatch = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})/);
        if (dashMatch) {
          const dd = dashMatch[1].padStart(2, "0");
          const mm = dashMatch[2].padStart(2, "0");
          const yyyy = dashMatch[3];
          return targetFormat === "YYYY-MM-DD" ? `${yyyy}-${mm}-${dd}` : `${dd}/${mm}/${yyyy}`;
        }

        const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (isoMatch) {
          const yyyy = isoMatch[1];
          const mm = isoMatch[2];
          const dd = isoMatch[3];
          return targetFormat === "YYYY-MM-DD" ? `${yyyy}-${mm}-${dd}` : `${dd}/${mm}/${yyyy}`;
        }

        const date = new Date(str);
        if (!isNaN(date.getTime())) {
          const dd = String(date.getDate()).padStart(2, "0");
          const mm = String(date.getMonth() + 1).padStart(2, "0");
          const yyyy = date.getFullYear();
          return targetFormat === "YYYY-MM-DD" ? `${yyyy}-${mm}-${dd}` : `${dd}/${mm}/${yyyy}`;
        }

        return str.split("T")[0].split(" ")[0].trim();
      };

      const rawStartDate =
        policyDetails.policyStartDate ||
        wfInput.policyStartDate ||
        wfInput.confirmedPolicyStartDate ||
        "";
      const rawEndDate =
        policyDetails.policyEndDate ||
        wfInput.policyEndDate ||
        wfInput.confirmedPolicyEndDate ||
        "";

      let startDate = formatDateOnly(rawStartDate);
      let endDate = formatDateOnly(rawEndDate);
      if (!startDate) {
        const today = new Date();
        startDate = formatDateOnly(today);
        const oneYearLater = new Date(today);
        oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
        oneYearLater.setDate(oneYearLater.getDate() - 1);
        endDate = formatDateOnly(oneYearLater);
      }

      // 13. DYNAMIC Plan Type & Family Size & Policy Tenure Resolution via GeneralKeyValueStore
      const rawPlanType = String(wfInput.planType || wfInput.basicDetails?.planType || "").trim();
      let resolvedPlanType = "";
      if (rawPlanType) {
        const lookedUp = await this.resolveGeneralKeyValue(rawPlanType);
        resolvedPlanType = lookedUp || rawPlanType;
      }
      if (!resolvedPlanType || /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(resolvedPlanType)) {
        resolvedPlanType = rawMembers.length > 1 ? "Family Floater" : "Individual";
      }

      const rawFamilySize = String(wfInput.familySize || wfInput.basicDetails?.familySize || "").trim();
      let resolvedFamilySize = "";
      if (rawFamilySize) {
        const lookedUp = await this.resolveGeneralKeyValue(rawFamilySize);
        resolvedFamilySize = lookedUp || rawFamilySize;
      }
      if (!resolvedFamilySize || /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(resolvedFamilySize)) {
        resolvedFamilySize = rawMembers.length > 0 ? `${rawMembers.length} Member(s)` : "2 Adults";
      }

      let tenureRaw = String(
        wfInput.confirmedPolicyTenure ||
        wfInput.policyTenure ||
        wfInput.basicDetails?.policyTenure ||
        policyDetails.policyPeriod ||
        "1"
      ).trim();

      if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(tenureRaw)) {
        const lookedUpTenure = await this.resolveGeneralKeyValue(tenureRaw);
        if (lookedUpTenure) tenureRaw = lookedUpTenure;
      }
      const tenureMatch = tenureRaw.match(/\d+/);
      const tenureYears = tenureMatch ? parseInt(tenureMatch[0], 10) : 1;
      const policyPeriod = isHealth
        ? (tenureYears > 1 ? `${tenureYears} Years` : "1 Year")
        : (policyDetails.policyPeriod || "1 Year");

      // Dynamic Product / Plan Name resolution
      let rawProductName = wfInput.productName || wfInput.product || "";
      const productCandidateId =
        wfInput.gProductId ||
        proposalInstance?.workflowDefinition?.gProductId ||
        paymentInstance?.workflowDefinition?.gProductId ||
        quoteInstance?.workflowDefinition?.gProductId;

      if (productCandidateId && /^[0-9a-f]{8}-[0-9a-f]{4}/i.test(productCandidateId)) {
        const lookedUpProd = await this.resolveGeneralKeyValue(productCandidateId);
        if (lookedUpProd) {
          rawProductName = lookedUpProd;
        }
      }

      if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(rawProductName)) {
        rawProductName = "";
      }

      if (!rawProductName) {
        if (insurerName.includes("SBI")) {
          rawProductName = "SBI Arogya Sanjeevani Policy";
        } else if (insurerName.includes("Galaxy")) {
          rawProductName = "Galaxy Health Insurance";
        } else if (insurerName.includes("Niva")) {
          rawProductName = "Niva Bupa Health Insurance";
        } else {
          rawProductName = policyDetails.planName || "Health Insurance Policy";
        }
      }

      const planName = isHealth
        ? (resolvedPlanType && !rawProductName.includes(resolvedPlanType) ? `${rawProductName} (${resolvedPlanType})` : rawProductName)
        : (wfInput.sel_policy_type
          ? `${wfInput.sel_policy_type} Motor Insurance`
          : policyDetails.planName || "Comprehensive Motor Insurance");

      const insurerCard = {
        insurerName,
        insurerLogo,
        planName,
        policyStartDate: startDate,
        policyEndDate: endDate,
        policyPeriod,
        totalPayable,
        formattedTotalPayable,
      };

      const vehicleCard = {
        registrationNumber:
          riskDetails.registrationNo ||
          wfInput.registrationNo ||
          wfInput.reg_no ||
          wfInput.registrationNumber ||
          wfInput.chassisNo ||
          "",
        make:
          riskDetails.make?.name ||
          wfInput.make ||
          wfInput.usr_make ||
          wfInput.vehicleMake ||
          "",
        model:
          riskDetails.model?.name ||
          wfInput.d2cmodel_master_availability ||
          wfInput.model ||
          wfInput.vehicleModel ||
          "",
        variant:
          riskDetails.variant?.name ||
          wfInput.variant ||
          wfInput.vehicleVariant ||
          "",
        fuelType:
          riskDetails.fuel?.name ||
          wfInput.fuel_type ||
          wfInput.fuelType ||
          "",
        engineNumber:
          wfInput.engineNo ||
          wfInput.engineNumber ||
          wfInput.engine_no ||
          "",
        chassisNumber:
          wfInput.chassisNo ||
          wfInput.chassisNumber ||
          wfInput.chassis_no ||
          "",
        registrationDate: formatDateOnly(
          riskDetails.registrationDate ||
          wfInput.registrationDate ||
          "",
        ),
        manufacturingYear: String(
          wfInput.YOM ||
          wfInput.manufacturingYear ||
          wfInput.mfgYear ||
          riskDetails.manufactureYear ||
          "",
        ),
        isVehicleFinanced: Boolean(wfInput.isFinancierDetails || wfInput.isVehicleFinanced),
        financierName: wfInput.financierName || null,
      };

      // Build Health Members & Coverage Card
      const insuredMembers = rawMembers.map((m: any) => ({
        relation: m.relation || m.relationship || "Self",
        title: m.title || "Mr.",
        firstName: m.firstName || m.first_name || "",
        lastName: m.lastName || m.last_name || "",
        fullName: [m.title, m.firstName || m.first_name, m.lastName || m.last_name].filter(Boolean).join(" ").trim() || m.name || "",
        dob: formatDateOnly(m.dob || m.dateOfBirth || ""),
        age: m.age || null,
        gender: m.gender || "",
        sumInsured: Number(m.sumInsured || wfInput.confirmedSumInsured || wfInput.sumInsured || 0),
        preExistingDiseases: m.ped || m.preExistingDiseases || [],
        medicalQuestions: m.medicalQuestions || [],
      }));

      const healthCard = isHealth
        ? {
          planType: resolvedPlanType,
          sumInsured: Number(wfInput.confirmedSumInsured || wfInput.sumInsured || (insuredMembers[0]?.sumInsured ?? 0)),
          policyTenure: policyPeriod,
          familySize: resolvedFamilySize,
          members: insuredMembers,
        }
        : null;

      const fullName = [
        wfInput.Title || wfInput.title,
        wfInput.firstName || wfInput.first_name,
        wfInput.lastName || wfInput.last_name,
      ].filter(Boolean).join(" ").trim();

      const proposerCard = {
        title: wfInput.Title || wfInput.title || "Mr.",
        firstName: wfInput.firstName || wfInput.first_name || "",
        lastName: wfInput.lastName || wfInput.last_name || "",
        fullName: fullName || wfInput.fullName || wfInput.name || wfInput.firstName || "",
        dob: formatDateOnly(wfInput.dob || wfInput.dateOfBirth || wfInput.birthDate || ""),
        age: wfInput.age || null,
        gender: wfInput.gender || (wfInput.Title === "Mr." ? "MALE" : "FEMALE"),
        email: wfInput.Email || wfInput.email || "",
        mobileNo: wfInput.mobileNo || wfInput.mobileNumber || wfInput.phone_no || wfInput.contactNo || "",
        panNumber: wfInput.CKYC_PAN_No || wfInput.panNumber || wfInput.pan || wfInput.panNo || "",
        customerType: wfInput.customerType || "Individual",
      };

      // Address parsing
      const rawAddr = String(wfInput.address || "").replace(/,\s*,/g, ",").trim();
      const addrParts = rawAddr.split(",").map((p) => p.trim()).filter(Boolean);

      let parsedCity = wfInput.city || "";
      let parsedState = wfInput.state || wfInput.IMDState || "";
      let parsedPin = wfInput.pincode || "";

      const pinMatch = rawAddr.match(/\b([1-9][0-9]{5})\b/);
      if (pinMatch) parsedPin = pinMatch[1];

      if (!parsedCity && addrParts.length >= 3) {
        parsedCity = addrParts[addrParts.length - 2] || "";
      }
      if (!parsedState && addrParts.length >= 2) {
        parsedState = (addrParts[addrParts.length - 1] || "").replace(/\b[1-9][0-9]{5}\b/, "").trim();
      }

      const commAddressCard = {
        address: rawAddr,
        address1: addrParts[0] || rawAddr,
        address2: addrParts.length > 3 ? addrParts.slice(1, -2).join(", ") : (addrParts[1] || ""),
        city: parsedCity,
        state: parsedState,
        pincode: parsedPin,
      };

      const regAddressCard = {
        address: wfInput.regAddress ? String(wfInput.regAddress).trim() : rawAddr,
        address1: wfInput.regAddress1 || commAddressCard.address1,
        address2: wfInput.regAddress2 || commAddressCard.address2,
        city: wfInput.regCity || commAddressCard.city,
        state: wfInput.regState || commAddressCard.state,
        pincode: wfInput.regPincode || commAddressCard.pincode,
        isSameAsCommunication: true,
      };

      const nomineeFullName = [
        wfInput.nomineeTitle,
        wfInput.nomineeFirstName || wfInput.nomineeName,
        wfInput.nomineeLastName,
      ].filter(Boolean).join(" ").trim();

      const nomineeCard = {
        nomineeName: nomineeFullName || wfInput.nomineeName || wfInput.nomineeFirstName || "",
        nomineeFirstName: wfInput.nomineeFirstName || "",
        nomineeRelation: wfInput.nomineeRelation || wfInput.nomineeRelationship || "",
        nomineeDob: formatDateOnly(wfInput.nomineeDob || wfInput.nomineeDateOfBirth || ""),
        nomineeAge: wfInput.nomineeAge || null,
        nomineeGender: wfInput.nomineeGender || "",
      };

      // 14. Payment Link Extraction (Deep exhaustive search across context & steps)
      const findPaymentUrlDeep = (target: any, depth = 0): string => {
        if (!target || depth > 6) return "";
        if (typeof target === "string") {
          const trimmed = target.trim();
          if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
            return trimmed;
          }
          return "";
        }
        if (Array.isArray(target)) {
          for (const item of target) {
            const found = findPaymentUrlDeep(item, depth + 1);
            if (found) return found;
          }
          return "";
        }
        if (typeof target === "object") {
          const urlKeys = [
            "paymentLink",
            "paymentUrl",
            "payment_link",
            "payment_url",
            "returnUrl",
            "returnURL",
            "redirectionURL",
            "redirectionUrl",
            "redirectUrl",
            "redirectURL",
            "paymentGatewayUrl",
            "paymentRedirectUrl",
            "shortUrl",
            "short_url",
            "payUrl",
            "checkoutUrl",
            "billdeskUrl",
            "url",
          ];
          for (const k of urlKeys) {
            if (target[k]) {
              const val = findPaymentUrlDeep(target[k], depth + 1);
              if (val) return val;
            }
          }
          const nestedContainers = [
            "rawResponseBody",
            "responsedetail",
            "response",
            "data",
            "output",
            "outputData",
            "paymentResponse",
            "payment",
            "result",
          ];
          for (const ck of nestedContainers) {
            if (target[ck]) {
              const val = findPaymentUrlDeep(target[ck], depth + 1);
              if (val) return val;
            }
          }
        }
        return "";
      };

      let paymentLink: string | null =
        findPaymentUrlDeep(wfInput) ||
        findPaymentUrlDeep(mainPaymentStep) ||
        findPaymentUrlDeep(paymentStepOutputs) ||
        findPaymentUrlDeep(proposalStepOutputs) ||
        null;
      let paymentFormHtml =
        mainPaymentStep.paymentFormHtml ||
        paymentStepOutputs["LIBERTY_PAYMENT_FORM_GEN"]?.paymentFormHtml ||
        paymentStepOutputs["RS_PAYMENT_FORM_GEN"]?.paymentFormHtml ||
        paymentStepOutputs["FG_PAYMENT_FORM_GEN"]?.paymentFormHtml ||
        null;

      if (!paymentFormHtml && paymentInstance?.stepInstances) {
        for (const s of paymentInstance.stepInstances) {
          if (s.outputData?.paymentFormHtml) {
            paymentFormHtml = s.outputData.paymentFormHtml;
            break;
          }
        }
      }

      if (!paymentLink && paymentInstance?.stepInstances) {
        for (const s of paymentInstance.stepInstances) {
          const found = findPaymentUrlDeep(s.outputData) || findPaymentUrlDeep(s.inputData);
          if (found) {
            paymentLink = found;
            break;
          }
        }
      }

      if (!paymentLink && proposalInstance?.stepInstances) {
        for (const s of proposalInstance.stepInstances) {
          const found = findPaymentUrlDeep(s.outputData) || findPaymentUrlDeep(s.inputData);
          if (found) {
            paymentLink = found;
            break;
          }
        }
      }

      // If paymentFormHtml exists, send paymentLink as null
      if (paymentFormHtml) {
        paymentLink = null;
      }
      const paymentId =
        mainPaymentStep.paymentId ||
        mainPaymentStep.orderId ||
        mainPaymentStep.id ||
        mainProposalStep.paymentId ||
        paymentInstance?.instanceKey ||
        "";

      const candidatePaymentKeys = [
        ...new Set(
          [
            paymentId,
            mainPaymentStep.orderId,
            mainPaymentStep.order_id,
            mainPaymentStep.orderid,
            mainPaymentStep.transactionId,
            mainPaymentStep.paymentId,
            paymentInstance?.id,
            paymentInstance?.instanceKey,
            proposalNumber,
          ]
            .filter((v) => v !== undefined && v !== null && String(v).trim() !== "")
            .map((v) => String(v).trim()),
        ),
      ];

      let paymentStatus = "INITIATED";
      if (candidatePaymentKeys.length > 0 || resolvedEntityId) {
        const callbackWf = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              ...candidatePaymentKeys.map((k) => ({ instanceKey: k })),
              ...candidatePaymentKeys.map((k) => ({ entityId: k })),
              ...(resolvedEntityId ? [{ entityId: String(resolvedEntityId) }] : []),
            ],
            workflowDefinition: { code: { contains: "PAYMENT_CALLBACK" } },
            isDeleted: false,
          },
          orderBy: { createdAt: "desc" },
        });

        if (callbackWf) {
          if (callbackWf.workflowStatus === "completed") {
            paymentStatus = "SUCCESS";
          } else if (callbackWf.workflowStatus === "failed") {
            paymentStatus = "FAILED";
          }
        }
      }

      if (!paymentFormHtml) {
        paymentFormHtml =
          mainPaymentStep.paymentFormHtml ||
          paymentStepOutputs["LIBERTY_PAYMENT_FORM_GEN"]?.paymentFormHtml ||
          paymentStepOutputs["RS_PAYMENT_FORM_GEN"]?.paymentFormHtml ||
          null;
      }

      const paymentFormData =
        mainPaymentStep.formData ||
        mainPaymentStep.data ||
        (mainPaymentStep.actionUrl ? mainPaymentStep : null);

      const paymentWindow =
        mainPaymentStep.paymentWindow ||
        wfInput.paymentWindow ||
        paymentInstance?.stepInstances?.find((s: any) => s.outputData?.paymentWindow)?.outputData?.paymentWindow ||
        null;

      const paymentType =
        mainPaymentStep.paymentType ||
        paymentWindow?.type ||
        wfInput.paymentType ||
        (paymentFormHtml ? "HTML_FORM" : paymentLink ? "LINK" : null);

      const paymentGateway =
        mainPaymentStep.paymentGateway ||
        mainPaymentStep.pgName ||
        paymentWindow?.gateway ||
        wfInput.paymentGateway ||
        null;

      const keyId =
        paymentWindow?.keyId ||
        mainPaymentStep.keyId ||
        wfInput.keyId ||
        null;

      // 15. Common Summary Structure (Health & Motor friendly)
      const commonSummary = {
        customerName: proposerCard.fullName || proposerCard.firstName || "",
        mobileNumber: proposerCard.mobileNo || "",
        email: proposerCard.email || "",
        planType: resolvedPlanType,
        policyTenure: policyPeriod,
        sumInsured: Number(healthCard?.sumInsured || wfInput.confirmedSumInsured || wfInput.sumInsured || 0),
        amountPayable: totalPayable,
        formattedAmountPayable: formattedTotalPayable,
        policyStartDate: startDate,
        policyEndDate: endDate,
        insurerName: insurerCard.insurerName,
        insurerLogo: insurerCard.insurerLogo,
        proposalNumber,
        quoteNumber,
        paymentType,
        paymentGateway,
        paymentLink: paymentFormHtml ? null : (paymentLink || null),
        paymentFormHtml,
        paymentStatus,
      };

      return {
        success: true,
        message: "Proposal and payment details retrieved successfully",
        data: {
          lob: isHealth ? "HEALTH" : "MOTOR",
          entityId: resolvedEntityId,
          proposalInstanceId: proposalInstance?.id || null,
          paymentInstanceId: paymentInstance?.id || null,
          summary: commonSummary,
          insurer: insurerCard,
          healthDetails: healthCard,
          vehicleDetails: isHealth && !vehicleCard.registrationNumber ? null : vehicleCard,
          proposerDetails: proposerCard,
          communicationAddress: commAddressCard,
          registrationAddress: regAddressCard,
          nomineeDetails: nomineeCard,
          proposal: {
            proposalNumber,
            quoteNumber,
            status: proposalInstance?.workflowStatus || "COMPLETED",
            premium: {
              netPremium: Number(premiumObj.netPremium || wfInput.basePremium || wfInput.netPremium || 0),
              gst: Number(premiumObj.gst || wfInput.tax || 0),
              totalPremium: totalPayable,
            },
          },
          payment: {
            paymentId,
            orderId: mainPaymentStep.orderId || paymentWindow?.orderId || mainPaymentStep.id || paymentId,
            transactionId: mainPaymentStep.transactionId || mainPaymentStep.orderId || paymentId || null,
            amount: totalPayable,
            currency: paymentWindow?.currency || mainPaymentStep.currency || "INR",
            paymentType,
            paymentGateway,
            keyId,
            razorpayKey: keyId,
            paymentWindow,
            notes: paymentWindow?.notes || mainPaymentStep.notes || null,
            receipt: mainPaymentStep.receipt || null,
            orderStatus: mainPaymentStep.orderStatus || null,
            paymentLink: paymentFormHtml ? null : (paymentLink || null),
            paymentFormHtml,
            paymentFormData,
            status: paymentStatus,
            isPaid: paymentStatus === "COMPLETED" || paymentStatus === "SUCCESS",
            isSharedPayment: Boolean(
              paymentInstance?.contextData?.isSharedPayment === true ||
              paymentInstance?.contextData?.isSharedPayment === "true" ||
              paymentInstance?.contextData?.isShare === true ||
              paymentInstance?.contextData?.source === "share" ||
              paymentInstance?.contextData?.channel === "share" ||
              proposalInstance?.contextData?.isSharedPayment === true ||
              proposalInstance?.contextData?.isSharedPayment === "true" ||
              wfInput?.isSharedPayment === true ||
              wfInput?.isSharedPayment === "true" ||
              wfInput?.isShare === true ||
              wfInput?.source === "share" ||
              wfInput?.channel === "share",
            ),
          },
        },
      };
    } catch (error) {
      this.logger.error("Failed to get proposal and payment details", error);
      return {
        success: false,
        message: error.message || "Failed to retrieve proposal and payment details",
      };
    }
  }
}
