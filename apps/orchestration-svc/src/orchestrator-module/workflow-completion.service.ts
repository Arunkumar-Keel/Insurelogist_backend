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

      // 1. Direct fetch if explicit IDs provided
      if (params.proposalInstanceId) {
        proposalInstance = await this.prisma.workflowInstance.findUnique({
          where: { id: params.proposalInstanceId },
          include: {
            workflowDefinition: { select: { code: true } },
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });
        if (proposalInstance?.entityId) resolvedEntityId = proposalInstance.entityId;
      }

      if (params.paymentInstanceId) {
        paymentInstance = await this.prisma.workflowInstance.findUnique({
          where: { id: params.paymentInstanceId },
          include: {
            workflowDefinition: { select: { code: true } },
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
            workflowDefinition: { select: { code: true } },
            stepInstances: { where: { isDeleted: false }, include: { step: true } },
          },
        });

        if (directInstance) {
          if (directInstance.entityId) resolvedEntityId = directInstance.entityId;
          const code = directInstance.workflowDefinition?.code || "";
          if (code.includes("PROPOSAL")) {
            proposalInstance = directInstance;
          } else if (code.includes("PYMT") || code.includes("PAYMENT")) {
            paymentInstance = directInstance;
          }
        } else if (!resolvedEntityId) {
          resolvedEntityId = params.instanceId;
        }
      }

      // 3. Find missing counterpart workflows via resolvedEntityId
      if (resolvedEntityId) {
        if (!proposalInstance) {
          proposalInstance = await this.prisma.workflowInstance.findFirst({
            where: {
              entityId: resolvedEntityId,
              workflowDefinition: { code: { contains: "PROPOSAL" } },
              isDeleted: false,
            },
            orderBy: { createdAt: "desc" },
            include: {
              workflowDefinition: { select: { code: true } },
              stepInstances: { where: { isDeleted: false }, include: { step: true } },
            },
          });
        }

        if (!paymentInstance) {
          paymentInstance = await this.prisma.workflowInstance.findFirst({
            where: {
              entityId: resolvedEntityId,
              workflowDefinition: { code: { contains: "PYMT" } },
              isDeleted: false,
            },
            orderBy: { createdAt: "desc" },
            include: {
              workflowDefinition: { select: { code: true } },
              stepInstances: { where: { isDeleted: false }, include: { step: true } },
            },
          });
        }
      }

      if (!proposalInstance && !paymentInstance) {
        return {
          success: false,
          message: "No workflow instance found for the provided identifier",
        };
      }

      // 4. Parse contextData from proposal workflow
      let context: any = {};
      if (proposalInstance?.contextData) {
        try {
          context =
            typeof proposalInstance.contextData === "string"
              ? JSON.parse(proposalInstance.contextData)
              : proposalInstance.contextData;
        } catch {
          context = {};
        }
      }
      const wfInput = context.workFlowInPut || context.input || context || {};

      // 5. Extract step outputs
      const proposalStepOutputs: Record<string, any> = {};
      for (const s of proposalInstance?.stepInstances || []) {
        if (s.step?.stepCode) {
          proposalStepOutputs[s.step.stepCode] = s.outputData;
        }
      }
      const mainProposalStep =
        proposalStepOutputs["CHOLA_PROPOSAL"] ||
        proposalStepOutputs["GODIGIT_PROPOSAL"] ||
        proposalStepOutputs["RS_UPDATE_VEHICLE_DETAILS"] ||
        proposalStepOutputs["UPDATE_PROPOSAL_RECORD"] ||
        proposalStepOutputs["PROPOSAL_STEP"] ||
        Object.values(proposalStepOutputs)[0] ||
        {};

      const paymentStepOutputs: Record<string, any> = {};
      for (const s of paymentInstance?.stepInstances || []) {
        if (s.step?.stepCode) {
          paymentStepOutputs[s.step.stepCode] = s.outputData;
        }
      }
      const mainPaymentStep =
        paymentStepOutputs["CHOLA_PAYMENT_URL"] ||
        paymentStepOutputs["GODIGIT_PAYMENT_URL"] ||
        paymentStepOutputs["RS_PAYMENT_FORM_GEN"] ||
        paymentStepOutputs["PAYMENT_STEP"] ||
        Object.values(paymentStepOutputs)[0] ||
        {};

      const riskDetails = mainProposalStep.riskDetails || {};
      const policyDetails = mainProposalStep.policyDetails || {};
      const premiumObj = mainProposalStep.premium || {};

      // 6. Proposal identifiers and pricing
      const proposalNumber =
        wfInput.proposalId ||
        mainProposalStep.proposalNo ||
        mainProposalStep.proposalNumber ||
        mainProposalStep.instanceKey ||
        "";
      const quoteNumber =
        wfInput.quoteId ||
        wfInput.quoteNumber ||
        mainProposalStep.quoteNo ||
        mainProposalStep.quoteId ||
        "";

      const totalPayable =
        Number(mainPaymentStep.premium) ||
        Number(typeof premiumObj === "number" ? premiumObj : premiumObj.totalPremium) ||
        Number(mainProposalStep.totalPremium) ||
        Number(mainProposalStep.premium) ||
        0;

      const formattedTotalPayable = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(totalPayable);

      // Insurer details
      const insurerName =
        mainProposalStep.insurerName ||
        (mainPaymentStep.gInsurerId === "afb2381a-e8bb-4e2d-9fb0-c46729fac01a" || wfInput.insurerCode === "RS"
          ? "Royal Sundaram General Insurance"
          : mainPaymentStep.gInsurerId
            ? "Cholamandalam MS General Insurance"
            : "Insurance Provider");
      const insurerLogo = mainProposalStep.insurerLogo || "";

      // Format dates helper
      const formatDateStr = (d: any): string => {
        if (!d) return "";
        const date = new Date(d);
        if (isNaN(date.getTime())) return String(d);
        const dd = String(date.getDate()).padStart(2, "0");
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const yyyy = date.getFullYear();
        return `${dd}/${mm}/${yyyy}`;
      };

      let startDate = policyDetails.policyStartDate || wfInput.policyStartDate || "";
      let endDate = policyDetails.policyEndDate || wfInput.policyEndDate || "";
      if (!startDate) {
        const today = new Date();
        startDate = formatDateStr(today);
        const oneYearLater = new Date(today);
        oneYearLater.setFullYear(oneYearLater.getFullYear() + 1);
        oneYearLater.setDate(oneYearLater.getDate() - 1);
        endDate = formatDateStr(oneYearLater);
      }

      // 7. Build Frontend Card Objects
      const insurerCard = {
        insurerName,
        insurerLogo,
        planName: wfInput.sel_policy_type
          ? `${wfInput.sel_policy_type} Motor Insurance`
          : policyDetails.planName || "Comprehensive Motor Insurance",
        policyStartDate: startDate,
        policyEndDate: endDate,
        policyPeriod: policyDetails.policyPeriod || "1 Year",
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
        registrationDate:
          riskDetails.registrationDate ||
          wfInput.registrationDate ||
          "",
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

      const fullName = [wfInput.Title, wfInput.firstName, wfInput.lastName].filter(Boolean).join(" ").trim();
      const proposerCard = {
        title: wfInput.Title || "Mr.",
        firstName: wfInput.firstName || "",
        lastName: wfInput.lastName || "",
        fullName: fullName || wfInput.firstName || "",
        dob: wfInput.dob || "",
        age: wfInput.age || null,
        gender: wfInput.gender || (wfInput.Title === "Mr." ? "MALE" : "FEMALE"),
        email: wfInput.Email || wfInput.email || "",
        mobileNo: wfInput.mobileNo || wfInput.mobileNumber || wfInput.phone_no || "",
        panNumber: wfInput.CKYC_PAN_No || wfInput.panNumber || wfInput.pan || "",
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

      const nomineeFullName = [wfInput.nomineeTitle, wfInput.nomineeFirstName, wfInput.nomineeLastName].filter(Boolean).join(" ").trim();
      const nomineeCard = {
        nomineeName: nomineeFullName || wfInput.nomineeFirstName || "",
        nomineeFirstName: wfInput.nomineeFirstName || "",
        nomineeRelation: wfInput.nomineeRelation || "",
        nomineeDob: wfInput.nomineeDob || "",
        nomineeAge: wfInput.nomineeAge || null,
        nomineeGender: wfInput.nomineeGender || "",
      };

      // Payment details
      const paymentLink =
        mainPaymentStep.paymentLink ||
        mainPaymentStep.responsedetail?.url ||
        "";
      const paymentFormHtml = mainPaymentStep.paymentFormHtml || null;
      const paymentId =
        mainPaymentStep.paymentId ||
        mainProposalStep.paymentId ||
        paymentInstance?.instanceKey ||
        "";
      let paymentStatus = "INITIATED";

      if (paymentId || resolvedEntityId) {
        const callbackWf = await this.prisma.workflowInstance.findFirst({
          where: {
            OR: [
              ...(paymentId ? [{ instanceKey: paymentId }, { entityId: paymentId }] : []),
              ...(resolvedEntityId ? [{ entityId: resolvedEntityId }] : []),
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

      return {
        success: true,
        message: "Proposal and payment details retrieved successfully",
        data: {
          entityId: resolvedEntityId,
          proposalInstanceId: proposalInstance?.id || null,
          paymentInstanceId: paymentInstance?.id || null,
          insurer: insurerCard,
          vehicleDetails: vehicleCard,
          proposerDetails: proposerCard,
          communicationAddress: commAddressCard,
          registrationAddress: regAddressCard,
          nomineeDetails: nomineeCard,
          proposal: {
            proposalNumber,
            quoteNumber,
            status: proposalInstance?.workflowStatus || "COMPLETED",
            premium: {
              netPremium: Number(premiumObj.netPremium || 0),
              gst: Number(premiumObj.gst || 0),
              totalPremium: totalPayable,
            },
          },
          payment: {
            paymentId,
            amount: totalPayable,
            paymentLink,
            paymentFormHtml,
            status: paymentStatus,
            isPaid: paymentStatus === "COMPLETED" || paymentStatus === "SUCCESS",
            isSharedPayment: Boolean(
              paymentInstance?.contextData?.isSharedPayment === true ||
              paymentInstance?.contextData?.isSharedPayment === "true" ||
              proposalInstance?.contextData?.isSharedPayment === true ||
              proposalInstance?.contextData?.isSharedPayment === "true" ||
              wfInput?.isSharedPayment === true ||
              wfInput?.isSharedPayment === "true",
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
