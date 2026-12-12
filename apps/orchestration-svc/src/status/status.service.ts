import { ResponseFactory } from "@app/shared";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { Logger } from "pino";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import { resolveNextAction } from "@app/shared/utils/resolve-next-action";
import {
  GetWorkflowResultResponse,
  WorkflowCancel,
  WorkflowComplete,
  WorkflowError,
  WorkflowMetadata,
  WorkflowPause,
  WorkflowResume,
  WorkflowStepResult,
} from "./dto/workflow-pause.dto";
import { WorkflowErrorMapper } from "./mappers/workflow-error.mapper";
import { WorkflowExecutorService } from "../orchestrator-module/WorkflowExecutor.service";

import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { QuoteComparisonHandler } from "../handlers/quote-comparison-handler/quote-comparison.handler";

@Injectable()
export class StatusService {
  constructor(
    private readonly auditHelper: AuditPublisher,
    private readonly repo: RepositoryService,
    @Inject("LOGGER") private readonly logger: Logger,
    private readonly errorMapper: WorkflowErrorMapper,
    private readonly workflowExecutor: WorkflowExecutorService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly quoteComparisonHandler: QuoteComparisonHandler,
  ) { }

  // async getStatus(instanceId: string, meta: any) {
  //   try {
  //     const instance = await this.repo.findActiveById<any>(
  //       'workflowInstance',
  //       instanceId
  //     );

  //     if (!instance) {
  //       this.logger.warn({ instanceId, meta }, 'Workflow instance not found');

  //       return ResponseFactory.notFound('Workflow instance not found');
  //     }

  //     const workflowDictionary = await this.repo.findActiveById<any>(
  //       'workflowDictionary',
  //       instance.workflowDictionaryId,
  //       { code: true }
  //     );

  //     const workflowStatus = instance?.workflowStatus;

  //     const steps = await this.repo.findAll<any>(
  //       'workflowStep',
  //       {
  //         where: { workflowDictionaryId: instance.workflowDictionaryId, isDeleted: false },
  //         select: { id: true, stepCode: true, stepName: true, stepOrder: true },
  //         orderBy: { stepOrder: 'asc' },
  //       }
  //     );

  //     let currentStepInstance = await this.repo.findFirst<any>(
  //       'workflowStepInstance',
  //       {
  //         workflowInstanceId: instanceId,
  //         stepStatus: 'running',
  //         isDeleted: false,
  //       },
  //       {
  //         step: { select: { id: true, stepCode: true, stepName: true, stepOrder: true } },
  //         stepStatus: true,
  //         outputData: true,
  //       }
  //     );

  //     if (!currentStepInstance) {
  //       [currentStepInstance] = await this.repo.findAll<any>(
  //         'workflowStepInstance',
  //         {
  //           where: {
  //             workflowInstanceId: instanceId,
  //             stepStatus: 'completed',
  //             isDeleted: false,
  //           },
  //           orderBy: { step: { stepOrder: 'desc' } },
  //           take: 1,
  //           include: {
  //             step: { select: { id: true, stepCode: true, stepName: true, stepOrder: true } },
  //           },
  //         }
  //       );
  //     }

  //     const currentStep = currentStepInstance?.step ?? null;

  //     const upcomingStep = currentStep
  //       ? steps.find((s) => s.stepOrder === currentStep.stepOrder + 1) ?? null
  //       : null;

  //     const completedSteps = currentStep && currentStep.stepOrder > 1
  //       ? currentStep.stepOrder - 1
  //       : 0;

  //     const totalSteps = steps.length;
  //     const completionPercentage =
  //       totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  //     const now = new Date();
  //     const elapsedMs = instance.startedAt
  //       ? now.getTime() - new Date(instance.startedAt).getTime()
  //       : 0;

  //     const avgStepTimeMs = completedSteps > 0 ? elapsedMs / completedSteps : 0;
  //     const remainingSteps = Math.max(totalSteps - completedSteps, 0);
  //     const estimatedRemainingMs = completedSteps > 0 ? avgStepTimeMs * remainingSteps : 0;

  //     const nextAction = resolveNextAction(workflowStatus ?? null, currentStep, upcomingStep);

  //     const result = {
  //       workflowInstanceId: instanceId,
  //       workflowCode: workflowDictionary?.code ?? null,
  //       workflowStatus: workflowStatus ?? null,
  //       workflowStatusCode: workflowStatus?.code ?? null,
  //       currentStepCode: currentStep?.stepCode ?? null,
  //       currentStepOrder: currentStep?.stepOrder ?? null,
  //       currentStepStatus: currentStepInstance?.stepStatus ?? null,
  //       completionPercentage,
  //       elapsedTime: elapsedMs,
  //       estimatedTime: estimatedRemainingMs,
  //       currentStep: currentStep
  //         ? {
  //           stepCode: currentStep.stepCode,
  //           stepName: currentStep.stepName,
  //           stepOrder: currentStep.stepOrder,
  //           stepStatus: currentStepInstance?.stepStatus ?? null,
  //           outputData: currentStepInstance?.outputData ?? null,
  //         }
  //         : null,
  //       nextAction,
  //       totalSteps,
  //       steps,
  //       errors: instance.errorMessage ?? null,
  //     };

  //     this.logger.info({ instanceId, result }, 'Workflow status retrieved successfully');

  //     await this.auditHelper
  //       .log({
  //         entityId: instanceId,
  //         entityTypeId: 'getStatus',
  //         actionDesc: 'VIEW',
  //         sourceService: 'orchestration-svc',
  //         severity: 'INFO',
  //         deltaData: result,
  //         requestId: meta?.requestId,
  //         correlationId: meta?.correlationId,
  //         ipAddress: meta?.ipAddress,
  //         userAgent: meta?.userAgent,
  //         performedByName: meta?.username,
  //         performedBy: meta?.createdBy,
  //         eventCategory: 'DOMAIN',
  //       })
  //       .catch((err) =>
  //         this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
  //       );
  //     return result;
  //   } catch (error) {
  //     this.logger.error({ instanceId, err: error }, 'getStatus failed');

  //     await this.auditHelper
  //       .log({
  //         entityTypeId: 'getStatus',
  //         entityId: instanceId,
  //         actionDesc: 'VIEW',
  //         sourceService: 'orchestration-svc',
  //         severity: 'ERROR',
  //         metadata: { error: error.message, stack: error.stack, instanceId },
  //         requestId: meta?.requestId,
  //         correlationId: meta?.correlationId,
  //         ipAddress: meta?.ipAddress,
  //         userAgent: meta?.userAgent,
  //         performedByName: meta?.username,
  //         performedBy: meta?.createdBy,
  //         eventCategory: 'DOMAIN',
  //       })
  //       .catch((err) =>
  //         this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
  //       );

  //     throw error;
  //   }
  // }
  async getStatus(instanceId: string, meta: any) {
    try {
      const instance = await this.repo.findActiveById<any>(
        "workflowInstance",
        instanceId,
      );
      if (!instance) {
        this.logger.warn({ instanceId, meta }, "Workflow instance not found");
        return ResponseFactory.notFound("Workflow instance not found");
      }

      const workflowDictionary = await this.repo.findActiveById<any>(
        "workflowDictionary",
        instance.workflowDictionaryId,
        { code: true },
      );
      const workflowStatus = instance?.workflowStatus;

      // ── All defined steps (ordered) ──────────────────────────────────────
      let steps = await this.repo.findAll<any>("workflowStep", {
        where: {
          workflowDictionaryId: instance.workflowDictionaryId,
          isDeleted: false,
        },
        select: { id: true, stepCode: true, stepName: true, stepOrder: true },
        orderBy: { stepOrder: "asc" },
      });

      // Filter out internal steps that shouldn't be shown to the frontend
      steps = steps.filter((s: any) => s.stepCode !== "VAAHAN_FETCH");

      // ── All step INSTANCES for this workflow run ──────────────────────────
      const stepInstances = await this.repo.findAll<any>(
        "workflowStepInstance",
        {
          where: { workflowInstanceId: instanceId, isDeleted: false },
          include: {
            step: {
              select: {
                id: true,
                stepCode: true,
                stepName: true,
                stepOrder: true,
              },
            },
          },
          orderBy: { step: { stepOrder: "asc" } },
        },
      );

      // ── Build step status map keyed by stepCode ───────────────────────────
      const stepStatusMap = new Map<string, any>();
      for (const si of stepInstances) {
        if (si?.step?.stepCode) {
          stepStatusMap.set(si.step.stepCode, si);
        }
      }

      // ── Merge defined steps with runtime status ───────────────────────────
      // outputData is serialized to JSON string — proto StepStatus.outputData is `string`
      const allStepsDetail = steps.map((step: any) => {
        const si = stepStatusMap.get(step.stepCode);
        const rawOutput = si?.outputData ?? null;
        return {
          stepCode: step.stepCode,
          stepName: step.stepName,
          stepOrder: step.stepOrder,
          status: si?.stepStatus ?? "pending",
          startedAt: si?.startedAt ?? null,
          completedAt: si?.completedAt ?? null,
          outputData:
            rawOutput !== null
              ? typeof rawOutput === "string"
                ? rawOutput
                : JSON.stringify(rawOutput)
              : null,
          errorMessage: si?.errorMessage ?? null,
        };
      });

      // ── Aggregate counts ──────────────────────────────────────────────────
      const completedSteps = allStepsDetail.filter(
        (s) => s.status === "completed",
      );
      const failedSteps = allStepsDetail.filter((s) => s.status === "failed");
      const runningSteps = allStepsDetail.filter((s) => s.status === "running");
      const pendingSteps = allStepsDetail.filter((s) => s.status === "pending");

      const completedCount = completedSteps.length;
      const totalSteps = steps.length;

      // ── Current step ──────────────────────────────────────────────────────
      const currentStepDetail =
        runningSteps[0] ?? completedSteps[completedSteps.length - 1] ?? null;

      const upcomingStep = currentStepDetail
        ? (steps.find(
          (s: any) => s.stepOrder === currentStepDetail.stepOrder + 1,
        ) ?? null)
        : null;

      // ── Progress & timing ─────────────────────────────────────────────────
      const completionPercentage =
        totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

      const now = new Date();
      const elapsedMs = instance.startedAt
        ? now.getTime() - new Date(instance.startedAt).getTime()
        : 0;
      const avgStepTimeMs = completedCount > 0 ? elapsedMs / completedCount : 0;
      const remainingSteps = Math.max(totalSteps - completedCount, 0);
      const estimatedRemainingMs =
        completedCount > 0 ? avgStepTimeMs * remainingSteps : 0;

      // ── Quote / streaming fields ──────────────────────────────────────────
      const stepsWithOutput = completedSteps
        .filter((s) => s.outputData !== null)
        .sort((a, b) => a.stepOrder - b.stepOrder);

      const readyQuoteCount = stepsWithOutput.length;
      const lastResultSequence = stepsWithOutput.at(-1)?.stepOrder ?? 0;
      const totalExpectedQuotes = totalSteps;

      // ── Overall status ────────────────────────────────────────────────────
      let overallStatus: "running" | "processing" | "completed" | "failed" =
        workflowStatus?.code ?? workflowStatus ?? "running";
      if (!overallStatus || overallStatus === "running") {
        if (failedSteps.length > 0) overallStatus = "failed";
        else if (completedCount === totalSteps && totalSteps > 0)
          overallStatus = "completed";
        else if (runningSteps.length > 0) overallStatus = "running";
        else overallStatus = (workflowStatus as any) || "running";
      }

      const nextAction = resolveNextAction(
        workflowStatus ?? null,
        currentStepDetail,
        upcomingStep,
      );

      const result = {
        // ── Backward-compat flat fields (existing gRPC consumer reads these) ─
        workflowInstanceId: instanceId,
        workflowStatus: workflowStatus ?? null,
        workflowStatusCode: workflowStatus?.code ?? overallStatus,
        currentStepCode: currentStepDetail?.stepCode ?? null,
        currentStepName: currentStepDetail?.stepName ?? null, // proto field 14
        currentStepOrder: currentStepDetail?.stepOrder ?? null,
        currentStepStatus: currentStepDetail?.status ?? null,

        // ── New enriched / streaming fields ──────────────────────────────────
        instanceId,
        workflowCode: workflowDictionary?.code ?? null,
        overallStatus, // proto field 16
        totalExpectedQuotes, // proto field 17
        readyQuoteCount, // proto field 18
        lastResultSequence, // proto field 19
        completionPercentage,
        elapsedTime: elapsedMs,
        estimatedTime: estimatedRemainingMs,
        totalSteps,

        stepSummary: {
          // proto field 21
          completed: completedCount,
          running: runningSteps.length,
          failed: failedSteps.length,
          pending: pendingSteps.length,
        },

        currentStep: currentStepDetail ?? null, // proto field 15 — outputData already string
        nextAction,
        steps: allStepsDetail, // proto field 8
        errors: instance.errorMessage ?? null,
      };

      this.logger.info(
        { instanceId, result },
        "Workflow status retrieved successfully",
      );

      await this.auditHelper
        .log({
          entityId: instanceId,
          entityTypeId: "getStatus",
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "INFO",
          deltaData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );
      return result;
    } catch (error) {
      this.logger.error({ instanceId, err: error }, "getStatus failed");

      await this.auditHelper
        .log({
          entityTypeId: "getStatus",
          entityId: instanceId,
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack, instanceId },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      throw error;
    }
  }
  async getCurrentStep(instanceId: string, meta: any) {
    try {
      const instance = await this.repo.findActiveById<any>(
        "workflowInstance",
        instanceId,
      );

      if (!instance) {
        this.logger.warn({ instanceId, meta }, "Workflow instance not found");
        return ResponseFactory.notFound("Workflow instance not found");
      }

      let steps = await this.repo.findAll<any>("workflowStep", {
        where: {
          workflowDictionaryId: instance.workflowDictionaryId,
          isDeleted: false,
        },
        select: {
          id: true,
          stepCode: true,
          stepName: true,
          stepOrder: true,
          config: true,
        },
        orderBy: { stepOrder: "asc" },
      });

      // Filter out internal steps that shouldn't be shown to the frontend
      steps = steps.filter((s: any) => s.stepCode !== "VAAHAN_FETCH");

      // Get the step instance that is currently running
      let currentStepInstance = await this.repo.findFirst<any>(
        "workflowStepInstance",
        {
          workflowInstanceId: instanceId,
          stepStatus: "running",
          isDeleted: false,
        },
        {
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
              config: true,
            },
          },
        },
      );

      if (!currentStepInstance) {
        this.logger.info({ instanceId }, "No running or completed steps found");
        return null;
      }

      const currentStep = currentStepInstance?.step ?? null;

      // Timing calculations
      const completedSteps = currentStep ? currentStep.stepOrder - 1 : 0;
      const totalSteps = steps.length;
      const now = new Date();
      const elapsedMs = instance.startedAt
        ? now.getTime() - new Date(instance.startedAt).getTime()
        : 0;
      const avgStepTimeMs = completedSteps > 0 ? elapsedMs / completedSteps : 0;
      const remainingSteps = Math.max(totalSteps - completedSteps, 0);
      const estimatedRemainingMs =
        completedSteps > 0 ? avgStepTimeMs * remainingSteps : 0;

      // Parse inputData if string
      const inputData =
        currentStepInstance?.inputData &&
          typeof currentStepInstance.inputData === "string"
          ? JSON.parse(currentStepInstance.inputData)
          : currentStepInstance?.inputData;

      const result = {
        workflowInstanceId: instanceId,
        Step: currentStep
          ? {
            stepCode: currentStep.stepCode,
            stepName: currentStep.stepName,
            stepOrder: currentStep.stepOrder,
            config: currentStep.config,
            stepStatus: currentStepInstance?.stepStatus ?? null,
            elapsedTime: elapsedMs,
            estimatedTime: estimatedRemainingMs,
            inputData,
            retryCount: currentStepInstance?.retryCount ?? 0,
          }
          : null,
        totalSteps,
        steps,
      };
      await this.auditHelper
        .log({
          entityTypeId: "getCurrentstep",
          entityId: instanceId,
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "INFO",
          deltaData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      this.logger.info(
        { instanceId, result },
        "Current running step retrieved successfully",
      );
      return result;
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: "getCurrentstep",
          entityId: instanceId,
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack, instanceId },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      this.logger.error({ instanceId, err: error }, "getCurrentStep failed");
      throw error;
    }
  }

  async workflowPause(payload: { meta?: any } & WorkflowPause) {
    const { meta, ...dto } = payload;
    try {
      const instance = await this.repo.findActiveById<any>(
        "workflowInstance",
        dto.id,
      );

      if (!instance) {
        return ResponseFactory.notFound("Workflow instance not found");
      }

      const currentStatus = instance?.workflowStatus;

      if (["cancelled", "paused"].includes(currentStatus)) {
        return ResponseFactory.badRequest(
          `Workflow cannot be paused in '${currentStatus}' state`,
        );
      }

      // Fetch ALL step instances
      const allStepInstances = await this.repo.findAll<any>(
        "workflowStepInstance",
        {
          where: {
            workflowInstanceId: dto.id,
            isDeleted: false,
          },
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
      );

      // Reset all steps
      if (allStepInstances.length > 0) {
        await Promise.all(
          allStepInstances.map((si: any) =>
            this.repo.update(
              "workflowStepInstance",
              { id: si.id },
              {
                stepStatus: "pending",
                outputData: null,
                errorMessage: null,
                startedAt: null,
                completedAt: null,
                retryCount: 0,
              },
            ),
          ),
        );
      }

      const currentStepInstance = allStepInstances[0] ?? null;

      const existingContextData = instance?.contextData ?? {};

      /**
       * Incoming payload values
       */
      const incomingIdv = (dto as any)?.IDV;
      const incomingAddons = (dto as any)?.addons;
      const incomingCoverages = (dto as any)?.coverages;
      const incomingdiscounts = (dto as any)?.discounts;
      const incomingCpaCoverWithInternalAgent = (dto as any)
        ?.cpaCoverWithInternalAgent;
      const incomingNoEffectiveDrivingLicense = (dto as any)
        ?.noEffectiveDrivingLicense;
      const incomingStandalonePAPolicy = (dto as any)?.standalonePAPolicy;
      const incomingZEOptedInPreviousPolicy = (dto as any)?.ZEOptedInPreviousPolicy;
      /**
       * Context patch object
       */
      const contextPatch: Record<string, any> = {};
      const CPACover = (dto as any)?.CPACover;
      if (CPACover !== undefined) {
        contextPatch.CPACover = CPACover;
      }
      if (incomingCpaCoverWithInternalAgent !== undefined) {
        contextPatch.cpaCoverWithInternalAgent =
          incomingCpaCoverWithInternalAgent;
      }
      if (incomingNoEffectiveDrivingLicense !== undefined) {
        contextPatch.noEffectiveDrivingLicense =
          incomingNoEffectiveDrivingLicense;
      }
      if (incomingStandalonePAPolicy !== undefined) {
        contextPatch.standalonePAPolicy = incomingStandalonePAPolicy;
      }
      if (incomingZEOptedInPreviousPolicy !== undefined) {
        contextPatch.ZEOptedInPreviousPolicy = incomingZEOptedInPreviousPolicy;
        if (existingContextData?.vehicleDetails) {
          contextPatch.vehicleDetails = {
            ...existingContextData.vehicleDetails,
            ZEOptedInPreviousPolicy: incomingZEOptedInPreviousPolicy,
          };
        }
      }
      /**
       * IDV update
       */
      if (incomingIdv != null && Number(incomingIdv) > 0) {
        contextPatch.IDV = Number(incomingIdv);
        contextPatch.idv_2 = Number(incomingIdv);
      }

      /**
       * Addons update
       */
      if (Array.isArray(incomingAddons)) {
        contextPatch.addons = incomingAddons;
      }

      /**
       * Coverages update
       */
      if (Array.isArray(incomingCoverages)) {
        contextPatch.coverages = incomingCoverages;
      }
      if (Array.isArray(incomingdiscounts)) {
        contextPatch.discounts = incomingdiscounts;
      }
      /**
       * Update workflow instance
       */
      await this.repo.update(
        "workflowInstance",
        { id: instance.id },
        {
          workflowStatus: "paused",
          contextData: {
            ...existingContextData,
            ...(Object.keys(contextPatch).length > 0 ? contextPatch : {}),
          },
        },
      );

      /**
       * Audit log
       */
      await this.auditHelper.log({
        entityTypeId: "workflowPause",
        entityId: dto.id,
        actionDesc: "PAUSE",
        sourceService: "orchestration-svc",
        severity: "INFO",
        deltaData: {
          previousStatus: currentStatus,
          newStatus: "paused",
          allStepsReset: true,
          totalStepsReset: allStepInstances.length,

          idvUpdated: !!contextPatch?.IDV,
          idv: contextPatch?.IDV ?? null,
          idv_2: contextPatch?.idv_2 ?? existingContextData?.idv_2 ?? null,

          addonsUpdated: Array.isArray(contextPatch?.addons),
          addonsCount: contextPatch?.addons?.length ?? 0,

          coveragesUpdated: Array.isArray(contextPatch?.coverages),
          coveragesCount: contextPatch?.coverages?.length ?? 0,
        },

        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      const totalSteps = allStepInstances.length;

      return {
        workflowInstanceId: dto.id,
        workflowCode: instance.workflowDictionaryId,
        workflowStatus: "paused",

        currentStepCode: currentStepInstance?.step?.stepCode ?? null,

        currentStepName: currentStepInstance?.step?.stepName ?? null,

        currentStepOrder: currentStepInstance?.step?.stepOrder ?? null,

        currentStepStatus: "pending",

        totalSteps,

        pausedStepsCount: allStepInstances.length,

        idv: contextPatch?.IDV ?? existingContextData?.IDV ?? null,

        addons: contextPatch?.addons ?? existingContextData?.addons ?? [],

        coverages:
          contextPatch?.coverages ?? existingContextData?.coverages ?? [],

        completionPercentage: 0,

        steps: allStepInstances.map((si: any) => ({
          stepId: si.id,
          stepCode: si.step?.stepCode,
          stepName: si.step?.stepName,
          stepOrder: si.step?.stepOrder,
          status: "pending",
          startedAt: null,
          completedAt: null,
        })),

        nextAction: {
          type: "resume",
          message:
            "Workflow is paused and all steps reset to pending. Call resume to continue execution.",
        },
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: "workflowPause",
          entityId: dto.id,
          actionDesc: "PAUSE",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: {
            error: error.message,
            stack: error.stack,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({
            action: "AUDIT_LOG_FAILED",
            error: err.message,
          }),
        );

      this.logger.error(
        {
          error: error.message,
          stack: error.stack,
        },
        "Workflow pause failed",
      );

      throw error;
    }
  }

  async workflowResume(payload: { meta?: any } & WorkflowResume) {
    const { meta, ...dto } = payload;

    try {
      const instance = await this.repo.findActiveById<any>(
        "workflowInstance",
        dto.id,
        undefined,
        {
          workflowDefinition: {
            include: {
              steps: {
                where: { isActive: true, isDeleted: false },
                include: { stepType: true, dependencies: true },
                orderBy: { stepOrder: "asc" },
              },
            },
          },
        },
      );

      if (!instance) {
        return ResponseFactory.notFound("Workflow instance not found");
      }

      const currentStatus = instance?.workflowStatus;

      const allowedStatuses = ["paused", "failed"];
      if (!allowedStatuses.includes(currentStatus)) {
        return ResponseFactory.badRequest(
          `Workflow cannot be resumed from '${currentStatus}' state`,
        );
      }

      // Fetch ALL step instances
      const allStepInstances = await this.repo.findAll<any>(
        "workflowStepInstance",
        {
          where: { workflowInstanceId: dto.id, isDeleted: false },
          include: {
            step: {
              select: {
                stepCode: true,
                stepName: true,
                stepOrder: true,
                isOptional: true,
                config: true,
              },
            },
          },
          orderBy: { step: { stepOrder: "asc" } },
        },
      );

      const firstStep =
        allStepInstances.sort(
          (a: any, b: any) =>
            (a.step?.stepOrder ?? 0) - (b.step?.stepOrder ?? 0),
        )[0] ?? null;

      if (!firstStep) {
        return ResponseFactory.badRequest("No steps found for this workflow");
      }

      const totalSteps = allStepInstances.length;

      const {
        pausedBy,
        pausedReason,
        pausedAt,
        pausedStepCodes,
        resumedBy: _prevResumedBy,
        resumeReason: _prevResumeReason,
        resumedAt: _prevResumedAt,
        ...remainingContext
      } = instance?.contextData ?? {};

      // Safely parse workFlowInPut — if it arrives as a JSON string (via gRPC), spreading
      // a raw string causes JS to enumerate characters: { "0": "{", "1": "\"", ... }
      let parsedWorkFlowInPut: Record<string, any> = {};
      if (dto.workFlowInPut) {
        if (typeof dto.workFlowInPut === "string") {
          try {
            parsedWorkFlowInPut = JSON.parse(dto.workFlowInPut);
          } catch (e) {
            this.logger.error(
              { error: e.message },
              "Failed to parse workFlowInPut JSON string during resume",
            );
          }
        } else if (typeof dto.workFlowInPut === "object") {
          parsedWorkFlowInPut = dto.workFlowInPut;
        }
      }

      const mergedContext = {
        ...remainingContext,
        ...parsedWorkFlowInPut,
        resumedBy: meta?.createdBy ?? null,
        resumeReason: dto?.resumeReason ?? null,
        resumedAt: new Date().toISOString(),
      };

      // Update workflow status → running
      await this.repo.update(
        "workflowInstance",
        { id: dto.id },
        {
          workflowStatus: "processing",
          updatedBy: meta?.createdBy,
          contextData: mergedContext,
        },
      );

      await this.auditHelper.log({
        entityTypeId: "workflowResume",
        entityId: dto.id,
        actionDesc: "RESUME",
        sourceService: "orchestration-svc",
        severity: "INFO",
        deltaData: {
          previousStatus: currentStatus,
          newStatus: "running",
          resumedBy: meta?.createdBy ?? null,
          resumeReason: dto?.resumeReason ?? null,
          totalSteps,
          idv: mergedContext?.IDV ?? null,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      const workflowDefinition = instance?.workflowDefinition;
      const allStepsToExecute = workflowDefinition?.steps ?? [];

      this.logger.info(
        {
          workflowInstanceId: dto.id,
          totalSteps,
        },
        "Resuming workflow - skipping completed steps and continuing from first pending step",
      );

      const hasParallelSteps = allStepsToExecute.some(
        (step: any) => step.isParallel,
      );

      if (hasParallelSteps) {
        await this.repo.update(
          "workflowInstance",
          { id: dto.id },
          {
            workflowStatus: "processing",
          },
        );

        this.workflowExecutor
          .executeWorkflow(
            instance,
            { ...workflowDefinition, steps: allStepsToExecute },
            mergedContext,
          )
          .then(async (executionResult: any) => {
            if (executionResult?.metadata?.mode !== "async") {
              const isPaused = executionResult?.metadata?.paused;
              await this.repo.update(
                "workflowInstance",
                { id: dto.id },
                {
                  workflowStatus: isPaused
                    ? "paused"
                    : executionResult.success
                      ? "completed"
                      : "failed",
                },
              );
            }
          })
          .catch((err) => {
            this.logger.error(
              {
                workflowInstanceId: dto.id,
                error: err.message,
                stack: err.stack,
              },
              "Background workflow resume execution failed",
            );
          });

        const stepCodes = allStepsToExecute.map((s: any) => s.stepCode);

        return {
          workflowInstanceId: dto.id,
          workflowCode: instance.workflowDictionaryId,
          workflowStatus: "processing",
          mode: "async",
          message: "Workflow resumed - executing in background",
          currentStepCode: firstStep?.step?.stepCode ?? null,
          currentStepName: firstStep?.step?.stepName ?? null,
          currentStepOrder: firstStep?.step?.stepOrder ?? null,
          currentStepStatus: "pending",
          totalSteps,
          queuedSteps: allStepsToExecute.length,
          stepCodes,
          pollUrl: `/orchestration/workflows/${dto.id}/completion`,
          outputData: {},
          idv: remainingContext?.IDV ?? null,
          nextAction: {
            type: "poll",
            message: `Poll /orchestration/workflows/${dto.id}/completion for completion.`,
          },
        };
      }

      const executionResult: any = await this.workflowExecutor.executeWorkflow(
        instance,
        { ...workflowDefinition, steps: allStepsToExecute },
        mergedContext,
      );

      const hasAsyncSteps = executionResult?.metadata?.mode === "async";

      if (hasAsyncSteps) {
        return {
          workflowInstanceId: dto.id,
          workflowCode: instance.workflowDictionaryId,
          workflowStatus: "processing",
          mode: "async",
          message:
            "Workflow resumed — all steps re-executing from scratch in background",
          currentStepCode: firstStep?.step?.stepCode ?? null,
          currentStepName: firstStep?.step?.stepName ?? null,
          currentStepOrder: firstStep?.step?.stepOrder ?? null,
          currentStepStatus: "pending",
          totalSteps,
          queuedSteps: executionResult.metadata?.queuedSteps ?? 0,
          stepCodes: executionResult.metadata?.stepCodes ?? [],
          pollUrl: `/orchestration/workflows/${dto.id}/completion`,
          outputData: executionResult.outputData ?? {},
          idv: remainingContext?.IDV ?? null,
          nextAction: {
            type: "poll",
            message: `Poll /orchestration/workflows/${dto.id}/completion for completion.`,
          },
        };
      }

      // Sync execution — update final status
      const isPaused = executionResult.metadata?.paused;
      await this.repo.update(
        "workflowInstance",
        { id: dto.id },
        {
          workflowStatus: isPaused
            ? "paused"
            : executionResult.success
              ? "completed"
              : "failed",
          completedAt: isPaused ? null : new Date(),
        },
      );

      // Fetch fresh step instances to reflect actual execution result
      const freshStepInstances = await this.repo.findAll<any>(
        "workflowStepInstance",
        {
          where: { workflowInstanceId: dto.id, isDeleted: false },
          include: {
            step: {
              select: { stepCode: true, stepName: true, stepOrder: true },
            },
          },
          orderBy: { step: { stepOrder: "asc" } },
        },
      );

      const completedCount = freshStepInstances.filter(
        (si: any) => si.stepStatus === "completed",
      ).length;

      return {
        workflowInstanceId: dto.id,
        workflowCode: instance.workflowDictionaryId,
        workflowStatus: isPaused
          ? "paused"
          : executionResult.success
            ? "completed"
            : "failed",
        mode: "sync",
        currentStepCode: firstStep?.step?.stepCode ?? null,
        currentStepName: firstStep?.step?.stepName ?? null,
        currentStepOrder: firstStep?.step?.stepOrder ?? null,
        currentStepStatus: firstStep?.stepStatus ?? null,
        totalSteps,
        completedSteps: completedCount,
        remainingSteps: totalSteps - completedCount,
        completionPercentage:
          totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0,
        idv: remainingContext?.IDV ?? null,
        steps: freshStepInstances.map((si: any) => ({
          stepId: si.id,
          stepCode: si.step?.stepCode,
          stepName: si.step?.stepName,
          stepOrder: si.step?.stepOrder,
          status: si.stepStatus,
          startedAt: si.startedAt?.toISOString() ?? null,
          completedAt: si.completedAt?.toISOString() ?? null,
        })),
        outputData: executionResult.outputData ?? {},
        error: executionResult.error ?? null,
        nextAction: {
          type: executionResult.success ? "completed" : "failed",
          message: executionResult.success
            ? "Workflow resumed and completed successfully."
            : "Workflow resumed but failed during execution.",
        },
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: "workflowResume",
          entityId: dto.id,
          actionDesc: "RESUME",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      this.logger.error(
        { error: error.message, stack: error.stack },
        "Workflow resume failed",
      );
      throw error;
    }
  }

  async workflowCancel(payload: { meta?: any } & WorkflowCancel) {
    const { meta, ...dto } = payload;
    try {
      const instance = await this.repo.findActiveById<any>(
        "workflowInstance",
        dto.id,
      );

      if (!instance) {
        return ResponseFactory.notFound("Workflow instance not found");
      }

      const statusKv = instance?.workflowStatus;

      if (!statusKv) {
        return ResponseFactory.badRequest("Workflow status not found");
      }

      const currentStatus = statusKv;
      if (["completed", "cancelled"].includes(currentStatus)) {
        ResponseFactory.badRequest(`Workflow already ${currentStatus}`);
      }

      // Get current step
      const currentStepInstance = await this.repo.findFirst<any>(
        "workflowStepInstance",
        { workflowInstanceId: dto.id, isDeleted: false },

        {
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
            },
          },
        },
      );

      // Update workflow to CANCELLED
      await this.repo.update(
        "workflowInstance",
        { id: dto.id },
        {
          workflowStatus: "cancelled",
          updatedBy: meta?.createdBy,
        },
      );

      // Audit log
      await this.auditHelper.log({
        entityTypeId: "workflowCancel",
        entityId: dto.id,
        actionDesc: "CANCEL",
        sourceService: "orchestration-svc",
        severity: "INFO",
        deltaData: {
          previousStatus: currentStatus,
          newStatus: "CANCELLED",
          cancelledBy: dto.cancelledBy,
          cancelReason: dto.cancelReason ?? null,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: "DOMAIN",
      });

      let result = {
        workflowInstanceId: dto.id,
        workflowStatus: "cancelled",
        currentStepCode: currentStepInstance?.step?.stepCode ?? null,
      };
      return result;
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: "workflowCancel",
          entityId: dto.id,
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );
      this.logger.error(
        { error: error.message, stack: error.stack },
        "Workflow cancel failed",
      );

      throw error;
    }
  }

  async workflowComplete(payload: { meta?: any } & WorkflowComplete) {
    const { meta, ...dto } = payload;
    try {
      const instance = await this.repo.findFirst<any>("workflowInstance", {
        id: dto.id,
        isDeleted: false,
      });

      if (!instance) {
        return ResponseFactory.notFound("Workflow instance not found");
      }

      const allowedWorkflowStatuses = ["running", "paused", "pending"];
      if (!allowedWorkflowStatuses.includes(instance.workflowStatus)) {
        return ResponseFactory.badRequest(
          `Workflow cannot proceed in ${instance.workflowStatus} state`,
        );
      }

      const stepInstance = await this.repo.findFirst<any>(
        "workflowStepInstance",
        {
          workflowInstanceId: dto.id,
          stepStatus: { in: ["pending", "running"] },
          isActive: true,
          isDeleted: false,
        },
        {
          id: true,
          stepStatus: true,
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
            },
          },
        },
      );

      if (!stepInstance) {
        return ResponseFactory.notFound("Workflow step instance not found");
      }
      // if (stepInstance.step.stepType.keyName !== 'user-task') {
      //  return ResponseFactory.badRequest( 'Only USER-TASK steps can be manually completed', ); }
      await this.repo.update(
        "workflowStepInstance",
        { id: stepInstance.id },
        {
          outputData: dto.workflowInput,
          stepStatus: "completed",
          updatedBy: meta?.createdBy,
        },
      );

      const incompleteSteps = await this.repo.findFirst<any>(
        "workflowStepInstance",
        {
          workflowInstanceId: dto.id,
          stepStatus: { in: ["pending", "running"] },
          isDeleted: false,
        },
      );

      let newWorkflowStatus = instance.workflowStatus;
      if (!incompleteSteps) {
        await this.repo.update(
          "workflowInstance",
          { id: dto.id },
          { workflowStatus: "completed" },
        );
        newWorkflowStatus = "completed";
      }

      await this.auditHelper.log({
        entityTypeId: "workflowComplete",
        entityId: stepInstance.id,
        actionDesc: "STEP_COMPLETE",
        sourceService: "orchestration-svc",
        severity: "INFO",
        deltaData: {
          workflowInstanceId: dto.id,
          stepCode: stepInstance.step.stepCode,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      return {
        workflowInstanceId: dto.id,
        workflowStatus: newWorkflowStatus,
        currentStepCode: stepInstance.step.stepCode,
        currentStepName: stepInstance.step.stepName,
        currentStepOrder: stepInstance.step.stepOrder,
        currentStepStatus: "completed",
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: "workflowComplete",
          entityId: dto.id,
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );
      this.logger.error(
        { error: error.message, stack: error.stack },
        "Workflow complete failed",
      );
      throw error;
    }
  }
  /**
   * Merges riskDetails across all terminal quote step outputs into a single
   * "common" object. Different insurers can return partial/stubbed riskDetails
   * (e.g. GoDigit returns model.name: null, cubicCapacity: null) while others
   * return the fully resolved values — this coalesces field-by-field, preferring
   * the first non-null/non-empty value found, so the most complete data wins
   * regardless of which insurer step ran first.
   */
  private extractCommonRiskDetails(
    stepInstances: any[],
  ): Record<string, any> | null {
    const riskDetailsList: any[] = stepInstances
      .map((si) => {
        const output =
          typeof si.outputData === "string"
            ? this.safeJsonParse(si.outputData)
            : si.outputData;
        return output?.riskDetails;
      })
      .filter(
        (rd) => rd !== null && rd !== undefined && typeof rd === "object",
      );

    if (riskDetailsList.length === 0) return null;

    const isEmpty = (val: any): boolean =>
      val === null ||
      val === undefined ||
      val === "" ||
      (typeof val === "object" &&
        !Array.isArray(val) &&
        Object.values(val).every(
          (v) => v === null || v === undefined || v === "",
        ));

    const merged: Record<string, any> = {};

    for (const rd of riskDetailsList) {
      for (let [key, value] of Object.entries(rd)) {
        // Changes made for Liberty: Strip time from riskDetails date fields
        if (key.toLowerCase().includes('date')) {
          value = this.stripTimeFromDateValue(value);
        }
        if (merged[key] === undefined || isEmpty(merged[key])) {
          if (!isEmpty(value)) {
            merged[key] = value;
          } else if (merged[key] === undefined) {
            // keep a placeholder so the key exists even if every source is empty
            merged[key] = value;
          }
        }
      }
    }

    return merged;
  }
  async getWorkflowResult(payload: {
    id: string;
    includeStepDetails?: boolean;
    includeContextData?: boolean;
    meta?: any;
  }): Promise<GetWorkflowResultResponse> {
    const { id, includeStepDetails, includeContextData, meta } = payload;
    try {
      // Step 1: Fetch workflow instance
      const workflowInstance = await this.repo.findFirst<any>(
        "workflowInstance",
        { id, isDeleted: false },
        undefined,
        {
          workflowDefinition: {
            include: {
              steps: {
                where: { isActive: true, isDeleted: false },
                include: {
                  dependents: {
                    where: { isActive: true, isDeleted: false },
                  },
                },
              },
            },
          },
          entityType: true,
        },
      );
      if (!workflowInstance) {
        this.logger.warn(
          { instanceId: id, meta },
          "Workflow instance not found",
        );

        await this.auditHelper
          .log({
            entityTypeId: "workflowResult",
            entityId: id,
            actionDesc: "VIEW",
            sourceService: "orchestration-svc",
            severity: "ERROR",
            metadata: { error: "Workflow instance not found", instanceId: id },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );

        return ResponseFactory.notFound(`Workflow instance ${id} not found`);
      }

      // Step 2: Validate workflow status
      const statusValidation = this.validateWorkflowStatus(
        workflowInstance.workflowStatus,
      );
      if (statusValidation) {
        await this.auditHelper
          .log({
            entityTypeId: "workflowResult",
            actionDesc: "VIEW",
            sourceService: "orchestration-svc",
            severity: "WARN",
            metadata: {
              error: "Workflow is still in progress",
              instanceId: id,
              currentStatus: workflowInstance.workflowStatus,
            },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: "DOMAIN",
          })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );

        return ResponseFactory.badRequest(
          `Workflow is still in progress. Current status: ${workflowInstance.workflowStatus}`,
        );
      }

      // Step 3: Fetch all workflow step instances
      let stepInstances = await this.fetchAllStepInstances(
        id,
        includeStepDetails || false,
      );

      const contextData =
        typeof workflowInstance?.contextData === "string"
          ? JSON.parse(workflowInstance.contextData)
          : workflowInstance?.contextData || {};
      console.log("contextDatacontextData", contextData);

      const isHealth = contextData?.productCategory === "health";

      // ── Enrich step outputs with Top Features (Health Only) ───────────────
      if (isHealth) {
        for (const si of stepInstances) {
          if (
            si?.outputData &&
            (si?.stepStatus === "completed" || si?.stepStatus === "running")
          ) {
            const stepCode = si.step?.stepCode || si.stepCode;
            if (
              stepCode?.includes("PRODUCT_SOURCING") ||
              stepCode?.includes("SOURCING") ||
              stepCode?.includes("TOKEN") ||
              stepCode?.startsWith("PREP")
            ) {
              continue;
            }
            const rawOutput =
              typeof si.outputData === "string"
                ? JSON.parse(si.outputData)
                : { ...si.outputData };
            const qResp = rawOutput.quoteResponse || rawOutput;
            const totalPremium =
              qResp.premiumBreakdown?.totalPremium ??
              qResp.premium ??
              rawOutput.premium ??
              0;

            if (totalPremium > 0) {
              rawOutput.quoteStatus = "SUCCESS";
              if (rawOutput.quoteResponse) {
                rawOutput.quoteResponse.quoteStatus = "SUCCESS";
              }
              si.outputData = rawOutput;
            }

            try {
              const insurerId =
                qResp.gInsurerId ||
                qResp.insurerId ||
                rawOutput.gInsurerId ||
                rawOutput.insurerId;
              const gSubProductId =
                qResp.gSubProductId ||
                rawOutput.gSubProductId ||
                qResp.productCode ||
                rawOutput.productCode;
              const gProductId = qResp.gProductId || rawOutput.gProductId;

              this.logger.info(
                {
                  stepCode: si.step?.stepCode,
                  insurerId,
                  gSubProductId,
                  gProductId,
                  rawOutput,
                  qResp,
                  totalPremium,
                },
                "[getWorkflowResult] Step Output Feature Resolution Data",
              );

              if (insurerId) {
                // 1. Fetch variantId (check explicit variantId from ApiRegistry first) and resolve variantName
                const matchedVariantId: string | null =
                  qResp.variantId || rawOutput.variantId || null;

                if (matchedVariantId) {
                  try {
                    let variantsRes: any = await this.grpcValidator.execute(
                      "motor_insurer",
                      "ListInsurerSubProductVariants",
                      {
                        gInsurerId: insurerId,
                        ...(gSubProductId ? { gSubProductId } : {}),
                        id: matchedVariantId,
                        limit: 100,
                      },
                    );
                    let variants = variantsRes?.items || [];
                    let matchedVariant = variants.find(
                      (v: any) => v.id === matchedVariantId,
                    );

                    if (!matchedVariant && gSubProductId) {
                      variantsRes = await this.grpcValidator.execute(
                        "motor_insurer",
                        "ListInsurerSubProductVariants",
                        {
                          gInsurerId: insurerId,
                          id: matchedVariantId,
                          limit: 100,
                        },
                      );
                      variants = variantsRes?.items || [];
                      matchedVariant = variants.find(
                        (v: any) => v.id === matchedVariantId,
                      );
                    }

                    if (matchedVariant?.variantName) {
                      if (rawOutput.quoteResponse) {
                        rawOutput.quoteResponse.variantName =
                          matchedVariant.variantName;
                      }
                      rawOutput.variantName = matchedVariant.variantName;
                      si.outputData = rawOutput;
                    }
                  } catch (err: any) {
                    this.logger.warn(
                      { error: err?.message },
                      "Variant name resolution skipped for step",
                    );
                  }
                }

                // 2. Fetch Insurer Features (overrides)
                const res: any = await this.grpcValidator.execute(
                  "motor_insurer",
                  "ListInsurerFeatures",
                  {
                    gInsurerId: insurerId,
                    ...(gSubProductId
                      ? { gSubProductId }
                      : gProductId
                        ? { gProductId }
                        : {}),
                    isHighlight: true,
                    isActive: true,
                  },
                );
                const features = res?.items || [];

                // Filter applicable features for this variant
                const applicableFeatures = features.filter((f: any) => {
                  if (!f.isApplicable) return false;
                  if (!f.iPlanVariantId) return true; // Applies to all variants
                  return f.iPlanVariantId === matchedVariantId;
                });

                if (applicableFeatures && applicableFeatures.length > 0) {
                  // Fetch GeneralFeatureMaster for feature titles
                  const staticGProductId =
                    "286e0c4f-47b5-41e6-a841-d780cf7c1edd";
                  const generalFeatureMap = new Map<string, any>();
                  try {
                    const masterRes: any = await this.grpcValidator.execute(
                      "masters",
                      "ListGeneralFeatureMaster",
                      { gProductId: staticGProductId, limit: 1000 },
                    );
                    for (const feat of masterRes?.items || []) {
                      generalFeatureMap.set(feat.id, feat);
                    }
                  } catch (err) {
                    this.logger.error(
                      "Failed to fetch GeneralFeatureMaster",
                      err,
                    );
                  }

                  const enrichedFeatures = applicableFeatures.map((f: any) => {
                    const masterFeat =
                      generalFeatureMap.get(f.gFeatureId) || {};
                    return {
                      featureId: f.gFeatureId || f.id,
                      featureTitle:
                        masterFeat.featureName || f.featureText || "Feature",
                      featureShortText:
                        masterFeat.featureName || f.featureText || "Feature",
                      featureText:
                        f.featureText || masterFeat.featureName || "Feature",
                      featureCrispValue:
                        f.featureCrispValue || f.featureText || "Covered",
                      featureScore:
                        f.scoreOverride || masterFeat.defaultScore || 0,
                      featureOrder:
                        f.orderOverride || masterFeat.defaultOrder || 0,
                    };
                  });

                  const sortedFeatures = enrichedFeatures.sort(
                    (a: any, b: any) =>
                      (a.featureOrder || 0) - (b.featureOrder || 0),
                  );

                  const topFeatures = sortedFeatures.slice(0, 3);

                  if (rawOutput.quoteResponse) {
                    rawOutput.quoteResponse.topFeatures = topFeatures;
                  } else {
                    rawOutput.topFeatures = topFeatures;
                  }
                  si.outputData = rawOutput;
                }
              }
            } catch (e) {
              this.logger.warn(
                { error: (e as any)?.message },
                "Feature enrichment skipped for step",
              );
            }
          }
        }
      }

      stepInstances = stepInstances.filter((step: any) => {
        if (step.outputData === null || step.outputData === undefined)
          return false;

        const stepCode = step.step?.stepCode || step.stepCode;
        const stepStatus = step.stepStatus || step.status;
        const output = step.outputData || {};

        // remove VAAHAN step
        if (
          stepCode === "VAAHAN_FETCH" ||
          stepCode === "CHOLA_IDV_CALC" ||
          stepCode === "CHOLA_PREMIUM_CALC" ||
          stepCode === "CHOLA_PAYMENT" ||
          stepCode === "RS_GET_KYC_STATUS_RESULTS" ||
          stepCode?.startsWith("PREP") ||
          stepCode?.includes("PRODUCT_SOURCING") ||
          stepCode?.includes("SOURCING") ||
          stepCode?.includes("TOKEN")
        ) {
          return false;
        }

        // if (output.success === false) {
        //   return false;
        // }
        // if (
        //   typeof output.ErrorMessage === "string" &&
        //   output.ErrorMessage.trim() !== ""
        // ) return false;

        if (stepStatus === "failed") {
          const hasKycFallback =
            output &&
            typeof output === "object" &&
            (output.nextAction != null ||
              output.isOvdRequired === true ||
              output.kycStatus != null);
          if (!hasKycFallback) {
            return false;
          }
        }

        return true;
      });

      const hasCompletedSteps = stepInstances.some(
        (si) => si.stepStatus === "completed",
      );

      let result: GetWorkflowResultResponse;

      if (
        workflowInstance.workflowStatus === "completed" ||
        workflowInstance.workflowStatus === "running" ||
        workflowInstance.workflowStatus === "processing" ||
        workflowInstance.workflowStatus === "paused" ||
        hasCompletedSteps
      ) {
        result = this.buildSuccessResponse(
          workflowInstance,
          stepInstances,
          includeStepDetails || false,
          includeContextData || false,
        );
      } else {
        result = this.buildErrorResponse(
          workflowInstance,
          stepInstances,
          includeStepDetails || false,
        );
      }

      this.logger.info(
        { instanceId: id, result },
        "Workflow result retrieved successfully",
      );

      await this.auditHelper
        .log({
          entityId: id,
          actionDesc: "VIEW_RESULT",
          sourceService: "orchestration-svc",
          severity: "INFO",
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );
      return result;
    } catch (error) {
      this.logger.error(
        { instanceId: id, err: error },
        "getWorkflowResult failed",
      );

      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: {
            error: error.message,
            stack: error.stack,
            instanceId: id,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: "DOMAIN",
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      // Re-throw if it's already a ResponseFactory error
      if (error.error) {
        throw error;
      }

      // Otherwise, wrap in internal error
      return ResponseFactory.internalError(
        "Failed to retrieve workflow result",
      );
    }
  }

  /**
   * Validates if workflow is in a terminal state
   * Returns true if invalid (still in progress), false if valid
   */
  private validateWorkflowStatus(status: any): boolean {
    // Return false to allow fetching partial results when the workflow is still executing
    // in the background (status running, processing, or paused).
    return false;
  }

  /**
   * Fetches all step instances with optimized query
   */
  private async fetchAllStepInstances(
    workflowInstanceId: string,
    includeDetails: boolean,
  ) {
    try {
      if (includeDetails) {
        return await this.repo.findAll<any>("workflowStepInstance", {
          where: { workflowInstanceId, isDeleted: false },
          include: {
            step: {
              select: {
                stepCode: true,
                stepName: true,
                stepOrder: true,
                stepType: { select: { keyName: true, code: true } },
              },
            },
          },
          orderBy: { step: { stepOrder: "asc" } },
        });
      }

      return await this.repo.findAll<any>("workflowStepInstance", {
        where: { workflowInstanceId, isDeleted: false },
        include: {
          step: { select: { stepCode: true, stepName: true, stepOrder: true } },
        },
        orderBy: { step: { stepOrder: "asc" } },
      });
    } catch (error) {
      this.logger.error(
        { workflowInstanceId, error: error.message },
        "Failed to fetch step instances",
      );
      return ResponseFactory.internalError(
        "Failed to fetch workflow step instances",
      );
    }
  }

  /**
   * Builds success response with extracted business data
   */
  // private buildSuccessResponse(
  //   workflowInstance: any,
  //   stepInstances: any[],
  //   includeStepDetails: boolean,
  //   includeContextData: boolean,
  // ): GetWorkflowResultResponse {
  //   try {
  //     const businessData = this.extractBusinessData(workflowInstance.contextData);

  //     const response: GetWorkflowResultResponse = {
  //       workflowInstanceId: workflowInstance.id,
  //       workflowStatus: workflowInstance.workflowStatus,
  //       resultData: {
  //         businessData: includeContextData
  //           ? businessData
  //           : this.sanitizeBusinessData(businessData),
  //         entityType: workflowInstance.entityType?.name,
  //         entityId: workflowInstance.entityId,
  //       },
  //       metadata: this.buildMetadata(workflowInstance),
  //     };

  //     if (includeStepDetails) {
  //       response.stepResults = this.mapStepResults(stepInstances);
  //     }

  //     return response;
  //   } catch (error) {
  //     this.logger.error(
  //       { workflowInstanceId: workflowInstance.id, error: error.message },
  //       'Failed to build success response',
  //     );
  //     return ResponseFactory.internalError('Failed to build workflow result');
  //   }
  // }
  // private buildSuccessResponse(
  //   workflowInstance: any,
  //   stepInstances: any[],
  //   includeStepDetails: boolean,
  //   includeContextData: boolean,
  // ): GetWorkflowResultResponse {
  //   try {
  //     const businessData = this.extractBusinessData(workflowInstance.contextData);

  //     // ── Completed step outputs — always included regardless of includeStepDetails ──
  //     // Each completed step that has outputData is collected, ordered by stepOrder.
  //     // This gives the caller all quote/result payloads without needing includeStepDetails=true.
  //     const completedStepOutputs = stepInstances
  //       .filter((si) => si.stepStatus === 'completed' && si.outputData !== null && si.outputData !== undefined)
  //       .sort((a, b) => (a.step?.stepOrder ?? 0) - (b.step?.stepOrder ?? 0))
  //       .map((si) => ({
  //         stepCode:    si.step?.stepCode   ?? null,
  //         stepName:    si.step?.stepName   ?? null,
  //         stepOrder:   si.step?.stepOrder  ?? null,
  //         completedAt: si.completedAt      ?? null,
  //         outputData:  si.outputData,                // raw object — consumer can parse as needed
  //       }));

  //     const response: GetWorkflowResultResponse = {
  //       workflowInstanceId: workflowInstance.id,
  //       workflowStatus:     workflowInstance.workflowStatus,

  //       // ✅ Top-level completed outputs — always present
  //       completedStepOutputs,

  //       resultData: {
  //         businessData: includeContextData
  //           ? businessData
  //           : this.sanitizeBusinessData(businessData),
  //         entityType: workflowInstance.entityType?.name,
  //         entityId:   workflowInstance.entityId,
  //       },
  //       metadata: this.buildMetadata(workflowInstance),
  //     };

  //     // Full step details only when explicitly requested
  //     if (includeStepDetails) {
  //       response.stepResults = this.mapStepResults(stepInstances);
  //     }

  //     return response;
  //   } catch (error) {
  //     this.logger.error(
  //       { workflowInstanceId: workflowInstance.id, error: error.message },
  //       'Failed to build success response',
  //     );
  //     return ResponseFactory.internalError('Failed to build workflow result');
  //   }
  // }
  //   /**
  //    * Builds error response with failure details
  //    */
  //  private buildErrorResponse(
  //     workflowInstance: any,
  //     stepInstances: any[],
  //     includeStepDetails: boolean,
  //   ): GetWorkflowResultResponse {
  //     try {
  //       const failedStep = stepInstances.find(
  //         (step) => step.stepStatus === 'failed',
  //       );

  //       const errorDetails = this.buildErrorDetails(workflowInstance, failedStep);

  //       // ✅ Include completed step outputs even on failed workflows
  //       // e.g. FG_QUOTE_API_CALL completed but CHOLA_IDV_CALC failed —
  //       // the FG quote result should still be returned to the caller
  //       // const completedStepOutputs = stepInstances
  //       //   .filter(
  //       //     (si) =>
  //       //       si.stepStatus === 'completed' &&
  //       //       si.outputData !== null &&
  //       //       si.outputData !== undefined,
  //       //   )
  //       //   .sort((a, b) => (a.step?.stepOrder ?? 0) - (b.step?.stepOrder ?? 0))
  //       //   .map((si) => ({
  //       //     stepCode:    si.step?.stepCode  ?? null,
  //       //     stepName:    si.step?.stepName  ?? null,
  //       //     stepOrder:   si.step?.stepOrder ?? null,
  //       //     completedAt: si.completedAt     ?? null,
  //       //     outputData:  si.outputData,
  //       //   }));
  // const completedStepOutputs = stepInstances
  //   .filter((si) => si.stepStatus === 'completed' && si.outputData != null)
  //   .sort((a, b) => (a.step?.stepOrder ?? 0) - (b.step?.stepOrder ?? 0))
  //   .map((si) => {
  //   const stepCode = si.step?.stepCode ?? null;
  //   const rawStepOutput = workflowInstance?.contextData?.stepOutputs?.[stepCode] ?? null;
  //   return {
  //     stepCode,
  //     stepName:    si.step?.stepName  ?? null,
  //     stepOrder:   si.step?.stepOrder ?? null,
  //     completedAt: si.completedAt     ?? null,
  //     outputData:  si.outputData,
  //     rawData:     rawStepOutput?.raw ?? null,
  //   };
  // });
  //       const response: GetWorkflowResultResponse = {
  //         workflowInstanceId:   workflowInstance.id,
  //         workflowStatus:       workflowInstance.workflowStatus,
  //         error:                errorDetails,
  //         // ✅ Partial results from steps that succeeded before the failure
  //         completedStepOutputs,
  //         metadata:             this.buildMetadata(workflowInstance),
  //       };

  //       if (includeStepDetails) {
  //         response.stepResults = this.mapStepResults(stepInstances);
  //       }

  //       return response;
  //     } catch (error) {
  //       this.logger.error(
  //         { workflowInstanceId: workflowInstance.id, error: error.message },
  //         'Failed to build error response',
  //       );
  //       return ResponseFactory.internalError('Failed to build workflow error details');
  //     }
  //   }
  /**
   * Merges policyDetails across all terminal quote step outputs into a single
   * "common" object (ncbPercent, policyStartDate, policyEndDate, IDVs, etc).
   * Same coalescing rule as riskDetails: some insurers return stubbed/null
   * fields (e.g. GoDigit's policyStartDate/policyEndDate are null) while
   * others return fully resolved values — first non-empty value per field wins.
   */

  // Changes made for Liberty: Strip time portion from date strings to ensure date-only display
  private stripTimeFromDateValue(val: any): any {
    if (typeof val === 'string') {
      // Matches DD/MM/YYYY HH:mm:ss or DD-MM-YYYY HH:mm:ss
      if (/^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\s+\d{1,2}:\d{2}(:\d{2})?/.test(val)) {
        return val.split(' ')[0].trim();
      }
      // Matches YYYY-MM-DDTHH:mm:ss or YYYY-MM-DD HH:mm:ss
      if (/^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}[T\s]\d{1,2}:\d{2}(:\d{2})?/.test(val)) {
        return val.split('T')[0].split(' ')[0].trim();
      }
    }
    return val;
  }

  // Changes made for Liberty: recursively sanitize date strings in outputData to remove time
  private sanitizeOutputDates(data: any): any {
    if (!data) return data;
    if (typeof data === 'string') {
      const parsed = this.safeJsonParse(data);
      if (parsed && typeof parsed === 'object') {
        return this.sanitizeOutputDates(parsed);
      }
      return this.stripTimeFromDateValue(data);
    }
    if (Array.isArray(data)) {
      return data.map((item) => this.sanitizeOutputDates(item));
    }
    if (typeof data === 'object') {
      const cleaned: Record<string, any> = {};
      for (const [k, v] of Object.entries(data)) {
        if (
          k.toLowerCase().includes('date') ||
          k === 'policyStartDate' ||
          k === 'policyEndDate'
        ) {
          cleaned[k] = this.stripTimeFromDateValue(v);
        } else if (typeof v === 'object' && v !== null) {
          cleaned[k] = this.sanitizeOutputDates(v);
        } else {
          cleaned[k] = v;
        }
      }
      return cleaned;
    }
    return data;
  }

  private extractCommonPolicyDetails(
    stepInstances: any[],
  ): Record<string, any> | null {
    const policyDetailsList: any[] = stepInstances
      .map((si) => {
        const output =
          typeof si.outputData === "string"
            ? this.safeJsonParse(si.outputData)
            : si.outputData;
        return output?.policyDetails;
      })
      .filter(
        (pd) => pd !== null && pd !== undefined && typeof pd === "object",
      );

    if (policyDetailsList.length === 0) return null;

    const isEmpty = (val: any): boolean =>
      val === null ||
      val === undefined ||
      val === "" ||
      val === 0 || // treat 0 as "unset" for fields like ncbPercent/lowerIdv where 0 means no data yet
      (typeof val === "object" &&
        !Array.isArray(val) &&
        Object.values(val).every(
          (v) => v === null || v === undefined || v === "",
        ));

    const merged: Record<string, any> = {};

    for (const pd of policyDetailsList) {
      for (let [key, value] of Object.entries(pd)) {
        // Changes made for Liberty: Strip time from policyStartDate, policyEndDate, or any date field
        if (
          key.toLowerCase().includes('date') ||
          key === 'policyStartDate' ||
          key === 'policyEndDate'
        ) {
          value = this.stripTimeFromDateValue(value);
        }
        if (merged[key] === undefined || isEmpty(merged[key])) {
          if (!isEmpty(value) || merged[key] === undefined) {
            merged[key] = value;
          }
        }
      }
    }

    return merged;
  }
  /**
   * Extracts a single "common" NCB percent across all terminal quote step outputs.
   * NCB is a property of the vehicle/proposer, not the insurer, so all quotes
   * *should* agree — this picks the most frequently occurring non-zero value
   * as a safety net against any single insurer returning a bad/default 0.
   */
  private extractCommonNcbPercent(stepInstances: any[]): number | null {
    const ncbValues: number[] = stepInstances
      .map((si) => {
        const output =
          typeof si.outputData === "string"
            ? this.safeJsonParse(si.outputData)
            : si.outputData;
        return output?.policyDetails?.ncbPercent;
      })
      .filter(
        (val: any) =>
          val !== null && val !== undefined && typeof val === "number",
      );

    if (ncbValues.length === 0) return null;

    const nonZero = ncbValues.filter((v) => v !== 0);
    const candidates = nonZero.length > 0 ? nonZero : ncbValues;

    const counts = new Map<number, number>();
    for (const val of candidates) {
      counts.set(val, (counts.get(val) ?? 0) + 1);
    }

    let common = candidates[0];
    let maxCount = 0;
    for (const [val, count] of counts) {
      if (count > maxCount) {
        maxCount = count;
        common = val;
      }
    }
    return common;
  }

  private safeJsonParse(str: string): any {
    try {
      return JSON.parse(str);
    } catch {
      return null;
    }
  }
  private buildSuccessResponse(
    workflowInstance: any,
    stepInstances: any[],
    includeStepDetails: boolean,
    includeContextData: boolean,
  ): GetWorkflowResultResponse {
    try {
      const businessData = this.extractBusinessData(
        workflowInstance.contextData,
      );

      // ── Terminal steps = steps that no other step depends on ──
      const allSteps = workflowInstance.workflowDefinition?.steps ?? [];
      const terminalStepCodes = new Set(
        allSteps
          .filter((s: any) => (s.dependents ?? []).length === 0)
          .map((s: any) => s.stepCode),
      );

      // ── Only include terminal step outputs ──
      const completedStepOutputs = stepInstances
        .filter(
          (si) =>
            terminalStepCodes.has(si.step?.stepCode) &&
            (si.stepStatus === "completed" || si.stepStatus === "failed") &&
            (si.outputData != null || si.stepStatus === "failed"),
        )
        .sort((a, b) => (a.step?.stepOrder ?? 0) - (b.step?.stepOrder ?? 0))
        .map((si) => ({
          stepCode: si.step?.stepCode ?? null,
          stepName: si.step?.stepName ?? null,
          stepOrder: si.step?.stepOrder ?? null,
          completedAt: si.completedAt ?? null,
          stepStatus: si.stepStatus, // ✅ shows 'failed' or 'completed'
          instanceKey: si.instanceKey ?? null,
          outputData: this.sanitizeOutputDates(si.outputData),
          errorMessage:
            si.errorMessage ??
            ((si.outputData as any)?.ErrorMessage ||
              (si.outputData as any)?.errorMessage ||
              ((si.outputData as any)?.success === false ||
              Number((si.outputData as any)?.status) >= 400
                ? (si.outputData as any)?.message
                : null) ||
              null),
        }));
      // Resolve entityId dynamically from workflowInstance, contextData, or completed step outputs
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
      if (!resolvedEntityId && Array.isArray(stepInstances)) {
        for (const si of stepInstances) {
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

      if (resolvedEntityId && !workflowInstance.entityId) {
        workflowInstance.entityId = resolvedEntityId;
        this.repo
          .update(
            "workflowInstance",
            { id: workflowInstance.id },
            { entityId: resolvedEntityId },
          )
          .catch((err) =>
            this.logger.warn(
              `Failed to backfill entityId on workflowInstance: ${err?.message}`,
            ),
          );
      }

      const response: GetWorkflowResultResponse = {
        workflowInstanceId: workflowInstance.id,
        workflowStatus: workflowInstance.workflowStatus,
        completedStepOutputs,
        resultData: {
          businessData: includeContextData
            ? businessData
            : this.sanitizeBusinessData(businessData),
          entityType: workflowInstance.entityType?.name,
          ncbPercent: this.extractCommonNcbPercent(stepInstances),
          policyDetails: this.extractCommonPolicyDetails(stepInstances),
          riskDetails: this.extractCommonRiskDetails(stepInstances),
          entityId: resolvedEntityId,
        },
        entityId: resolvedEntityId,
        metadata: this.buildMetadata(workflowInstance),
      };

      if (includeStepDetails) {
        response.stepResults = this.mapStepResults(stepInstances);
      }

      return response;
    } catch (error) {
      this.logger.error(
        { workflowInstanceId: workflowInstance.id, error: error.message },
        "Failed to build success response",
      );
      return ResponseFactory.internalError("Failed to build workflow result");
    }
  }

  private buildErrorResponse(
    workflowInstance: any,
    stepInstances: any[],
    includeStepDetails: boolean,
  ): GetWorkflowResultResponse {
    try {
      const failedStep = stepInstances.find(
        (step) => step.stepStatus === "failed",
      );
      const errorDetails = this.buildErrorDetails(workflowInstance, failedStep);

      // ── Terminal steps only ──
      const allSteps = workflowInstance.workflowDefinition?.steps ?? [];
      const terminalStepCodes = new Set(
        allSteps
          .filter((s: any) => (s.dependents ?? []).length === 0)
          .map((s: any) => s.stepCode),
      );

      const completedStepOutputs = stepInstances
        .filter(
          (si) =>
            terminalStepCodes.has(si.step?.stepCode) &&
            (si.stepStatus === "completed" || si.stepStatus === "failed") && // ✅ include failed
            (si.outputData != null || si.stepStatus === "failed"),
        )
        .sort((a, b) => (a.step?.stepOrder ?? 0) - (b.step?.stepOrder ?? 0))
        .map((si) => ({
          stepCode: si.step?.stepCode ?? null,
          stepName: si.step?.stepName ?? null,
          stepOrder: si.step?.stepOrder ?? null,
          completedAt: si.completedAt ?? null,
          stepStatus: si.stepStatus, // ✅ shows 'failed' or 'completed'
          instanceKey: si.instanceKey ?? null,
          outputData: this.sanitizeOutputDates(si.outputData),
          errorMessage: si.errorMessage ?? null, // ✅ shows failure reason
        }));

      // Resolve entityId dynamically from workflowInstance, contextData, or completed step outputs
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
      if (!resolvedEntityId && Array.isArray(stepInstances)) {
        for (const si of stepInstances) {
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

      const response: GetWorkflowResultResponse = {
        workflowInstanceId: workflowInstance.id,
        workflowStatus: workflowInstance.workflowStatus,
        error: errorDetails,
        completedStepOutputs,
        entityId: resolvedEntityId,
        resultData: {
          businessData: {},
          entityType: workflowInstance.entityType?.name,
          ncbPercent: null,
          policyDetails: null,
          riskDetails: null,
          entityId: resolvedEntityId,
        },
        metadata: this.buildMetadata(workflowInstance),
      };

      if (includeStepDetails) {
        response.stepResults = this.mapStepResults(stepInstances);
      }

      return response;
    } catch (error) {
      this.logger.error(
        { workflowInstanceId: workflowInstance.id, error: error.message },
        "Failed to build error response",
      );
      return ResponseFactory.internalError(
        "Failed to build workflow error details",
      );
    }
  }
  /**
   * Extracts business data from contextData
   */
  private extractBusinessData(contextData: any): Record<string, any> {
    if (!contextData) return {};

    const businessFields = [
      "quoteId",
      "proposalId",
      "policyId",
      "policyNumber",
      "premiumAmount",
      "coverageDetails",
      "customerId",
      "customerName",
      "vehicleDetails",
      "insurerResponse",
      "effectiveDate",
      "expiryDate",
    ];

    const extracted: Record<string, any> = {};

    for (const field of businessFields) {
      if (contextData[field] !== undefined) {
        let val = contextData[field];
        // Changes made for Liberty: Strip time from businessData date fields
        if (field.toLowerCase().includes('date')) {
          val = this.stripTimeFromDateValue(val);
        }
        extracted[field] = val;
      }
    }

    // Handle nested data
    if (contextData.quote) extracted.quote = contextData.quote;
    if (contextData.policy) extracted.policy = contextData.policy;
    if (contextData.proposal) extracted.proposal = contextData.proposal;

    return extracted;
  }

  /**
   * Sanitizes business data for response (removes sensitive info)
   */
  private sanitizeBusinessData(
    businessData: Record<string, any>,
  ): Record<string, any> {
    const sanitized = { ...businessData };
    const sensitiveFields = [
      "apiKey",
      "authToken",
      "password",
      "internalNotes",
      "debugInfo",
    ];

    for (const field of sensitiveFields) {
      delete sanitized[field];
    }

    return sanitized;
  }

  /**
   * Builds error details with user-friendly messages
   */
  private buildErrorDetails(
    workflowInstance: any,
    failedStep: any,
  ): WorkflowError {
    const errorMessage =
      failedStep?.errorMessage ||
      workflowInstance.errorMessage ||
      "Unknown error";
    const errorCode = this.errorMapper.extractErrorCode(errorMessage);
    const userFriendlyMessage =
      this.errorMapper.getUserFriendlyMessage(errorCode);

    return {
      errorCode,
      errorMessage,
      userFriendlyMessage,
      failedStepCode: failedStep?.step?.stepCode,
      failedAt: failedStep?.updatedAt?.toISOString(),
      errorDetails: {
        retryCount: failedStep?.retryCount?.toString(),
        stepName: failedStep?.step?.stepName,
        workflowStatus: workflowInstance.workflowStatus,
      },
    };
  }

  /**
   * Maps step instances to step results
   */
  private mapStepResults(stepInstances: any[]): WorkflowStepResult[] {
    return stepInstances.map((step) => ({
      workflowStepId: step.id,
      stepCode: step.step.stepCode,
      stepName: step.step.stepName,
      stepStatus: step.stepStatus,
      startedAt: step.startedAt?.toISOString(),
      completedAt: step.completedAt?.toISOString(),
      instanceKey: step.instanceKey ?? null,
      inputData: step.inputData,
      outputData: this.sanitizeOutputDates(step.outputData),
      errorMessage: step.errorMessage,
      retryCount: step.retryCount,
    }));
  }

  /**
   * Builds workflow metadata
   */
  private buildMetadata(workflowInstance: any): WorkflowMetadata {
    return {
      workflowCode: workflowInstance.workflowDefinition.code,
      workflowName: workflowInstance.workflowDefinition.name,
      version: workflowInstance.workflowDefinition.version,
      startedBy: workflowInstance.startedBy,
      startedAt: workflowInstance.startedAt.toISOString(),
      completedAt: workflowInstance.completedAt?.toISOString(),
      iRegistryId: workflowInstance.iRegistryId,
      gProductId: workflowInstance.workflowDefinition.gProductId,
    };
  }

  /**
   * Get detailed result for a specific workflow step
   */
  async getWorkflowStepResult(payload: {
    workflowInstanceId: string;
    stepCode: string;
    meta?: any;
  }) {
    const { workflowInstanceId, stepCode, meta } = payload;

    try {
      // Step 1: Verify workflow instance exists
      const workflowInstance = await this.repo.findFirst<any>(
        "workflowInstance",
        { id: workflowInstanceId, isDeleted: false },
      );

      if (!workflowInstance) {
        this.logger.warn(
          { workflowInstanceId, stepCode, meta },
          "Workflow instance not found",
        );

        await this.auditHelper
          .log({
            actionDesc: "VIEW_STEP_RESULT",
            sourceService: "orchestration-svc",
            severity: "ERROR",
            metadata: {
              error: "Workflow instance not found",
              workflowInstanceId,
              stepCode,
            },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );

        throw new NotFoundException("Workflow instance not found");
      }

      // Step 2: Find the specific step definition
      const stepDefinition = await this.repo.findFirst<any>("workflowStep", {
        workflowDictionaryId: workflowInstance.workflowDictionaryId,
        stepCode: stepCode,
        isDeleted: false,
      });

      if (!stepDefinition) {
        this.logger.warn(
          { workflowInstanceId, stepCode },
          "Step definition not found",
        );

        await this.auditHelper
          .log({
            actionDesc: "VIEW_STEP_RESULT",
            sourceService: "orchestration-svc",
            severity: "ERROR",
            metadata: {
              error: "Step not found in workflow definition",
              workflowInstanceId,
              stepCode,
            },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );

        throw new NotFoundException(
          `Step '${stepCode}' not found in workflow definition`,
        );
      }

      const stepInstance = await this.repo.findFirst<any>(
        "workflowStepInstance",
        {
          workflowInstanceId: workflowInstanceId,
          workflowStepId: stepDefinition.id,
          isDeleted: false,
        },
        undefined,
        {
          step: {
            include: {
              stepType: true, // Include the full stepType relation
            },
          },
        },
      );

      if (!stepInstance) {
        this.logger.warn(
          { workflowInstanceId, stepCode },
          "Step instance not found - step may not have been executed yet",
        );

        await this.auditHelper
          .log({
            actionDesc: "VIEW_STEP_RESULT",
            sourceService: "orchestration-svc",
            severity: "WARN",
            metadata: {
              error: "Step not yet executed",
              workflowInstanceId,
              stepCode,
            },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({
              action: "AUDIT_LOG_FAILED",
              error: err.message,
            }),
          );

        throw new NotFoundException(
          `Step '${stepCode}' has not been executed yet`,
        );
      }

      // Step 4: Calculate execution duration
      const executionDuration = this.calculateStepDuration(
        stepInstance.startedAt,
        stepInstance.completedAt,
      );

      // Step 5: Build comprehensive step result
      const result = {
        workflowInstanceId: workflowInstanceId,
        workflowStatus: workflowInstance.workflowStatus,
        step: {
          workflowStepId: stepInstance.id,
          stepCode: stepInstance.step.stepCode,
          stepName: stepInstance.step.stepName,
          stepOrder: stepInstance.step.stepOrder,
          stepType: stepInstance.step.stepType?.keyName ?? null,
          stepTypeCode: stepInstance.step.stepType?.code ?? null,
          config: stepInstance.step.config,
        },
        execution: {
          status: stepInstance.stepStatus ?? null,
          statusName: stepInstance.stepStatus ?? null,
          startedAt: stepInstance.startedAt?.toISOString() ?? null,
          completedAt: stepInstance.completedAt?.toISOString() ?? null,
          executionDuration: executionDuration,
          retryCount: stepInstance.retryCount ?? 0,
        },
        data: {
          inputData: stepInstance.inputData ?? null,
          outputData: stepInstance.outputData ?? null,
        },
        error: stepInstance.errorMessage
          ? {
            errorMessage: stepInstance.errorMessage,
            errorCode: this.errorMapper.extractErrorCode(
              stepInstance.errorMessage,
            ),
            userFriendlyMessage: this.errorMapper.getUserFriendlyMessage(
              this.errorMapper.extractErrorCode(stepInstance.errorMessage),
            ),
          }
          : null,
        metadata: {
          createdAt: stepInstance.createdAt?.toISOString() ?? null,
          updatedAt: stepInstance.updatedAt?.toISOString() ?? null,
        },
      };

      this.logger.info(
        { workflowInstanceId, stepCode, result },
        "Step result retrieved successfully",
      );

      await this.auditHelper
        .log({
          entityId: stepInstance.id,
          actionDesc: "VIEW_STEP_RESULT",
          sourceService: "orchestration-svc",
          severity: "INFO",
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      return result;
    } catch (error) {
      this.logger.error(
        { workflowInstanceId, stepCode, err: error },
        "getWorkflowStepResult failed",
      );

      await this.auditHelper
        .log({
          actionDesc: "VIEW_STEP_RESULT",
          sourceService: "orchestration-svc",
          severity: "ERROR",
          metadata: {
            error: error.message,
            stack: error.stack,
            workflowInstanceId,
            stepCode,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message }),
        );

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException(
        "Failed to retrieve workflow step result",
      );
    }
  }

  /**
   * Helper method to calculate step execution duration
   */
  private calculateStepDuration(
    startedAt: Date | null,
    completedAt: Date | null,
  ): number | null {
    if (!startedAt) return null;

    const endTime = completedAt ? new Date(completedAt) : new Date();
    const startTime = new Date(startedAt);

    return endTime.getTime() - startTime.getTime();
  }
  /**
   * Compare health quotes across multiple insurers/plans for a given workflow instance
   */
  // async getHealthQuoteComparison(
  //   params:
  //     | string
  //     | {
  //         workflowInstanceId?: string;
  //         gSubProductIds?: string[];
  //       },
  //   filterGSubProductIdsPositional?: string[],
  //   filterStepCodesPositional?: string[],
  // ) {
  //   if (typeof params === "string") {
  //     return this.quoteComparisonHandler.getHealthQuoteComparison({
  //       workflowInstanceId: params,
  //       gSubProductIds: filterGSubProductIdsPositional,
  //     });
  //   }
  //   return this.quoteComparisonHandler.getHealthQuoteComparison(params || {});
  // }
}
