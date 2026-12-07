import { Injectable, Logger } from "@nestjs/common";
import { ApiCallHandler } from "../handlers/api-call-handler/api-call-handler.service";
import { VaahanFetchHandler } from "../handlers/vaahan-fetch-handler/vaahan.handler";
import { PrismaService } from "../prisma/prisma.service";
import { PrepareContextHandler } from "../handlers/prepare-context-handler/prepare-context-handler.service";
import { StoreDomainRecordHandler } from "../handlers/store-domain-record-handler/store-domain-record-handler.service";
import { UpdateDomainRecordHandler } from "../handlers/update-domain-record-handler/update-domain-record-handler.service";
import { ProposalValidationHandler } from "../handlers/proposal-validation-handler/proposal-validation-handler.service";
import { FormLoaderHandler } from "../handlers/form-loader-handler/form-loader-handler.service";
import { FieldMappingService } from "../handlers/api-call-handler/field-mapping.service";
import { QuoteComparisonHandler } from "../handlers/quote-comparison-handler/quote-comparison.handler";
import { HtmlFormGeneratorHandler } from "../handlers/html-form-handler/html-form-handler.service";
import { PdfGeneratorHandler } from "../handlers/pdf-generator-handler/pdf-generator-handler.service";
import { NotificationHandler } from "../handlers/notification-handler/notification-handler.service";

@Injectable()
export class StepExecutorService {
  private readonly logger = new Logger(StepExecutorService.name);

  constructor(
    private readonly apiCallHandler: ApiCallHandler,
    private readonly vaahanFetchHandler: VaahanFetchHandler,
    private readonly prisma: PrismaService,
    private readonly prepareContextHandler: PrepareContextHandler,
    private readonly storeDomainRecordHandler: StoreDomainRecordHandler,
    private readonly updateDomainRecordHandler: UpdateDomainRecordHandler,
    private readonly proposalValidationHandler: ProposalValidationHandler,
    private readonly formLoaderHandler: FormLoaderHandler,
    private readonly fieldMappingService: FieldMappingService,
    private readonly quoteComparisonHandler: QuoteComparisonHandler,
    private readonly htmlFormGeneratorHandler: HtmlFormGeneratorHandler,
    private readonly pdfGeneratorHandler: PdfGeneratorHandler,
    private readonly notificationHandler: NotificationHandler,
  ) {}

  private async markStepInstanceSkipped(stepInstanceId: string) {
    // Replace this with your ORM/Sequelize/TypeORM update
    // Example using Sequelize:
    // await StepInstance.update({ status: 'skipped' }, { where: { id: stepInstanceId } });

    this.logger.debug(`Step instance ${stepInstanceId} marked as skipped`);
  }

  // Execute a single workflow step
  async executeStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    executionContext: Record<string, any>,
  ) {
    try {
      this.logger.log(`Executing step: ${step.stepCode}`, {
        stepInstanceId: stepInstance.id,
        stepType: step.stepType?.code,
      });
      // console.log('stepstep in stepstep', step);

      // Parse step config (stored as JSON in database)
      const config =
        typeof step.config === "string"
          ? JSON.parse(step.config)
          : step.config || {};

      // Route to appropriate handler based on step type
      const stepType = step.stepType?.code;
      // console.log('stepTypestepTypestepType', stepType);
      if (stepType === "RC_VAAHAN_FETCH") {
        const vehicleNo =
          workFlowInPut.registrationNo || workFlowInPut.vehicleNo;

        if (!vehicleNo) {
          this.logger.log(
            `Skipping RC_VAAHAN_FETCH step because no vehicle number provided`,
            { stepInstanceId: stepInstance.id },
          );

          // Mark the step instance as skipped in DB
          await this.markStepInstanceSkipped(stepInstance.id);

          return {
            success: true,
            outputData: null,
            skipped: true,
          };
        }

        // Only execute if vehicleNo exists
        return await this.executeRcVaahanFetchStep(
          stepInstance,
          step,
          workFlowInPut,
          executionContext,
        );
      }

      if (stepType === "IDV_CALC") {
        return await this.executeIdvCalcStep(
          stepInstance,
          step,
          executionContext,
        );
      }
      switch (stepType) {
        case "API_CALL":
          return await this.executeApiCallStep(
            stepInstance,
            step,
            workFlowInPut,
            config,
            executionContext,
          );

        case "PREPARE_CONTEXT":
          return await this.prepareContextHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "STORE_DOMAIN_RECORD":
          return await this.storeDomainRecordHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "UPDATE_DOMAIN_RECORD":
          return await this.updateDomainRecordHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "FORM":
          return await this.formLoaderHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "PROPOSAL_VALIDATION":
          return await this.proposalValidationHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "TRANS_REQ":
        case "TRANS_RES":
        case "MAPPING":
          return await this.executeMappingStep(
            stepInstance,
            step,
            workFlowInPut,
            config,
            executionContext,
          );

        case "DECISION":
          return await this.executeDecisionStep(
            workFlowInPut,
            config,
            executionContext,
          );

        case "approval":
          return await this.executeApprovalStep(workFlowInPut, config);

        case "HEALTH_QUOTE_COMPARISON":
        case "LOAD_QUOTE_COMPARISON":
        case "QUOTE_COMPARISON":
        case "COMPARISON":
          return await this.executeQuoteComparisonStep(
            stepInstance,
            step,
            workFlowInPut,
            executionContext,
          );

        case "HTML_FORM_GENERATION":
          return await this.htmlFormGeneratorHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "PDF_GENERATION":
          return await this.pdfGeneratorHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        case "NOTIFICATION":
          return await this.notificationHandler.execute(
            stepInstance,
            step,
            workFlowInPut,
          );

        default:
          throw new Error(`Unsupported step type: ${stepType}`);
      }
    } catch (error) {
      this.logger.error(`Step execution failed: ${step.stepCode}`, {
        stepInstanceId: stepInstance.id,
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: "STEP_EXECUTION_ERROR",
          message: error.message,
        },
      };
    }
  }

  private isStepFinished(status: string): boolean {
    return ["completed", "failed", "skipped"].includes(status);
  }

  private async areAllInsurerStepsFinished(
    workflowInstanceId: string,
  ): Promise<boolean> {
    const allSteps = await this.prisma.workflowStepInstance.findMany({
      where: {
        workflowInstanceId,
        isDeleted: false,
      },
      select: {
        stepStatus: true,
        step: {
          select: {
            stepType: { select: { code: true } },
          },
        },
      },
    });

    const insurerSteps = allSteps.filter(
      (s) => s.step?.stepType?.code === "API_CALL",
    );

    if (insurerSteps.length === 0) return true;

    return insurerSteps.every((s) => this.isStepFinished(s.stepStatus));
  }

  private async executeIdvCalcStep(
    stepInstance: any,
    step: any,
    executionContext: Record<string, any>,
  ): Promise<{
    success: boolean;
    outputData: any;
    error?: any;
  }> {
    try {
      const workflowInstanceId = executionContext.workflowInstanceId;

      if (!workflowInstanceId) {
        throw new Error("Missing workflowInstanceId in executionContext");
      }

      this.logger.log("Executing IDV_CALC step", {
        stepInstanceId: stepInstance.id,
        workflowInstanceId,
      });

      let retries = 30;

      while (retries > 0) {
        const allSteps = await this.prisma.workflowStepInstance.findMany({
          where: {
            workflowInstanceId,
            isDeleted: false,
          },
          select: {
            stepStatus: true,
            step: {
              select: {
                stepType: { select: { code: true } },
              },
            },
          },
        });
        const insurerSteps = allSteps.filter(
          (s) => s.step?.stepType?.code === "API_CALL",
        );
        const hasActiveSteps = insurerSteps.some((s) =>
          ["pending", "running"].includes(s.stepStatus),
        );
        if (!hasActiveSteps) break;
        await new Promise((res) => setTimeout(res, 1000));
        retries--;
      }

      //  STEP 2: FETCH COMPLETED STEPS
      const completedSteps = await this.prisma.workflowStepInstance.findMany({
        where: {
          workflowInstanceId,
          stepStatus: "completed",
          isDeleted: false,
        },
        select: {
          outputData: true,
          step: {
            select: {
              stepCode: true,
              stepType: { select: { code: true } },
            },
          },
        },
      });

      const idvEntries: Array<{
        stepCode: string;
        insurerName?: string;
        lowerIdv: number;
        higherIdv: number;
        selectedIdv: number;
        recommendedIdv: number;
      }> = [];

      for (const si of completedSteps) {
        if (si.step?.stepType?.code !== "API_CALL") continue;

        const output = si.outputData as Record<string, any>;
        if (!output) continue;

        if (output?.Status === "Fail") continue;

        const policyDetails = output?.policyDetails;
        if (!policyDetails) continue;

        const lowerIdv = parseFloat(policyDetails.lowerIdv);
        const higherIdv = parseFloat(policyDetails.higherIdv);

        if (!lowerIdv || !higherIdv || isNaN(lowerIdv) || isNaN(higherIdv)) {
          this.logger.warn("Invalid IDV → skipping", {
            stepCode: si.step?.stepCode,
          });
          continue;
        }

        idvEntries.push({
          stepCode: si.step?.stepCode,
          insurerName: output?.insurerName ?? null,
          lowerIdv,
          higherIdv,
          selectedIdv: parseFloat(policyDetails.selectedIdv) || 0,
          recommendedIdv: parseFloat(policyDetails.recommendedIdv) || 0,
        });
      }

      if (idvEntries.length === 0) {
        this.logger.warn("No valid IDV values found", {
          workflowInstanceId,
        });

        return {
          success: true,
          outputData: {
            overallLowerIdv: null,
            overallHigherIdv: null,
            idvRange: null,
            avgRecommendedIdv: null,
            totalInsurerCount: 0,
            idvBreakdown: [],
            message: "No valid IDV data available",
          },
        };
      }

      const overallLowerIdv = Math.min(...idvEntries.map((e) => e.lowerIdv));
      const overallHigherIdv = Math.max(...idvEntries.map((e) => e.higherIdv));

      const avgRecommendedIdv = Math.round(
        idvEntries.reduce((sum, e) => sum + (e.recommendedIdv || 0), 0) /
          idvEntries.length,
      );
      const workflowInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstanceId },
        select: { contextData: true },
      });

      const wfContext =
        workflowInstance?.contextData &&
        typeof workflowInstance.contextData === "object" &&
        !Array.isArray(workflowInstance.contextData)
          ? (workflowInstance.contextData as Record<string, any>)
          : {};

      const selectedIdv = wfContext?.IDV ?? null;
      const outputData = {
        overallLowerIdv,
        overallHigherIdv,
        idvRange: overallHigherIdv - overallLowerIdv,
        avgRecommendedIdv,
        selectedIdv,
        totalInsurerCount: idvEntries.length,
        idvBreakdown: idvEntries,
      };

      this.logger.log("IDV_CALC step completed", {
        stepInstanceId: stepInstance.id,
        overallLowerIdv,
        overallHigherIdv,
        insurerCount: idvEntries.length,
      });

      return {
        success: true,
        outputData,
      };
    } catch (error) {
      this.logger.error("IDV_CALC step failed", {
        stepInstanceId: stepInstance.id,
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: "IDV_CALC_ERROR",
          message: error.message,
        },
      };
    }
  }
  private async executeRcVaahanFetchStep(
    stepInstance: any,
    step: any,
    workFlowInput: Record<string, any>,
    executionContext: Record<string, any>,
  ) {
    try {
      const workflowInstanceId = executionContext.workflowInstanceId;
      const workflowDictionaryId =
        step.workflowDictionaryId || step.workflow_dictionary_id;

      const vehicleNo =
        workFlowInput.registrationNo ||
        workFlowInput.vehicleNo ||
        workFlowInput.registrationNo ||
        workFlowInput.vehicleNo;
      if (!workflowInstanceId || !workflowDictionaryId || !vehicleNo) {
        throw new Error(
          "Missing workflowInstanceId, workflowDictionaryId or vehicleNo",
        );
      }

      const result = await this.vaahanFetchHandler.handleWorkstep({
        workflowInstanceId,
        workflowDictionaryId,
        vehicleNo,
      });

      return {
        success: true,
        outputData: result,
      };
    } catch (error) {
      return {
        success: false,
        outputData: null,
        error: {
          code: "RC_VAAHAN_FETCH_ERROR",
          message: error.message,
        },
      };
    }
  }
  /**
   * Execute API call step
   */
  private async executeApiCallStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    config: any,
    executionContext: Record<string, any>,
  ) {
    // console.log(executionContext, "executionContext")
    try {
      this.logger.debug("Executing API call step", {
        stepCode: step.stepCode,
        operationCode: config.operationCode,
      });

      // Call API handler with complete context
      const result = await this.apiCallHandler.execute(
        stepInstance,
        {
          ...step,
          config: {
            ...config,
            executionContext, // Pass execution context for advanced use cases
          },
        },
        workFlowInPut,
      );
      return result;
    } catch (error) {
      return {
        success: false,
        outputData: null,
        error: {
          code: "API_CALL_ERROR",
          message: error.message,
        },
      };
    }
  }

  /**
   * Execute mapping step (FieldMappingService without API call).
   * Resolves insurerRegistryId and apiCategoryId from:
   *   1. step config (seeder JSON)
   *   2. executionContext (set by WorkflowExecutor)
   *   3. workFlowInPut (cascaded from previous steps)
   */
  private async executeMappingStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    config: any,
    executionContext: Record<string, any>,
  ) {
    this.logger.debug("Executing Mapping/Transform step");

    try {
      const insurerRegistryId =
        config.insurerRegistryId ||
        executionContext.insurerRegistryId ||
        workFlowInPut.insurerRegistryId ||
        workFlowInPut.iRegistryId ||
        "";

      const apiCategoryId =
        config.apiCategoryId ||
        executionContext.apiCategoryId ||
        workFlowInPut.apiCategoryId ||
        "";

      const schemaId =
        step.schemaId ||
        config.schemaId ||
        config.requestSchemaId ||
        config.responseSchemaId ||
        "";

      const workflowInstanceId = executionContext.workflowInstanceId;
      const gSubProductId =
        config.gSubProductId ||
        executionContext.gSubProductId ||
        workFlowInPut.gSubProductId;

      // dataDirection: "request" or "response" (default: "response")
      const dataDirection: "request" | "response" =
        config.dataDirection === "request" ? "request" : "response";

      this.logger.debug("MAPPING step resolved params", {
        stepCode: step.stepCode,
        insurerRegistryId,
        apiCategoryId,
        schemaId,
        workflowInstanceId,
        gSubProductId,
        dataDirection,
      });

      if (!insurerRegistryId) {
        throw new Error(
          `MAPPING step "${step.stepCode}" is missing insurerRegistryId. ` +
            `Add "insurerRegistryId": "<id>" to this step's config JSON in the seeder/DB.`,
        );
      }

      if (!apiCategoryId) {
        throw new Error(
          `MAPPING step "${step.stepCode}" is missing apiCategoryId. ` +
            `Add "apiCategoryId": "<id>" to this step's config JSON in the seeder/DB.`,
        );
      }

      let transformedData: Record<string, any>;

      if (dataDirection === "request") {
        transformedData = await this.fieldMappingService.transformRequest(
          workFlowInPut,
          insurerRegistryId,
          apiCategoryId,
          schemaId,
          workflowInstanceId,
          gSubProductId,
        );
      } else {
        // default: response direction
        transformedData = await this.fieldMappingService.transformResponse(
          workFlowInPut,
          insurerRegistryId,
          apiCategoryId,
          schemaId,
          workflowInstanceId,
          gSubProductId,
        );
      }

      return {
        success: true,
        outputData: transformedData,
        error: null,
      };
    } catch (error) {
      this.logger.error("MAPPING step failed", {
        stepCode: step.stepCode,
        error: error.message,
      });
      return {
        success: false,
        outputData: null,
        error: {
          code: "MAPPING_STEP_ERROR",
          message: error.message,
        },
      };
    }
  }

  /**
   * Execute form/validation step
   */
  private async executeFormStep(
    workFlowInPut: Record<string, any>,
    config: any,
  ) {
    this.logger.debug("Executing form validation step");

    const requiredFields = config.requiredFields || [];
    const missingFields: string[] = [];

    for (const field of requiredFields) {
      if (!workFlowInPut[field]) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return {
        success: false,
        outputData: null,
        error: {
          code: "VALIDATION_ERROR",
          message: `Required fields missing: ${missingFields.join(", ")}`,
        },
      };
    }

    return {
      success: true,
      outputData: workFlowInPut,
      error: null,
    };
  }

  /**
   * Execute decision step (conditional logic)
   */
  private async executeDecisionStep(
    workFlowInPut: Record<string, any>,
    config: any,
    executionContext: Record<string, any>,
  ) {
    this.logger.debug("Executing decision step");

    // Simple decision logic based on config
    const condition = config.condition || "true";

    try {
      // Evaluate condition (you can use a safer evaluation library in production)
      const result = this.evaluateCondition(condition, {
        ...workFlowInPut,
        ...executionContext,
      });

      return {
        success: true,
        outputData: {
          ...workFlowInPut,
          decisionResult: result,
        },
        error: null,
      };
    } catch (error) {
      return {
        success: false,
        outputData: null,
        error: {
          code: "DECISION_ERROR",
          message: error.message,
        },
      };
    }
  }

  /**
   * Execute approval step
   */
  private async executeApprovalStep(
    workFlowInPut: Record<string, any>,
    config: any,
  ) {
    this.logger.debug("Executing approval step");

    // In a real system, this would trigger an approval workflow
    // For now, auto-approve based on config
    const autoApprove = config.autoApprove || false;

    if (autoApprove) {
      return {
        success: true,
        outputData: {
          ...workFlowInPut,
          approvalStatus: "approved",
        },
        error: null,
      };
    }

    // Otherwise, mark as pending approval
    return {
      success: false,
      outputData: null,
      error: {
        code: "APPROVAL_PENDING",
        message: "Manual approval required",
      },
    };
  }

  /**
   * Execute webhook step
   */
  private async executeWebhookStep(
    workFlowInPut: Record<string, any>,
    config: any,
  ) {
    this.logger.debug("Executing webhook step");

    // In a real system, this would send a webhook and wait for response
    // For now, just return success
    return {
      success: true,
      outputData: {
        ...workFlowInPut,
        webhookSent: true,
      },
      error: null,
    };
  }

  /**
   * Evaluate condition expression
   * IMPORTANT: In production, use a safe expression evaluator library
   */
  public evaluateCondition(
    condition: string,
    context: Record<string, any>,
  ): boolean {
    if (!condition || condition === "true") {
      return true;
    }

    try {
      // Filter context to only valid JS identifiers to avoid SyntaxError in new Function
      const validIdentifierRegex = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;
      const validContextKeys = Object.keys(context).filter((key) =>
        validIdentifierRegex.test(key),
      );
      const validContextValues = validContextKeys.map((key) => context[key]);

      // Create a function with the valid context keys as arguments
      const evaluator = new Function(
        ...validContextKeys,
        `return ${condition};`,
      );

      return Boolean(evaluator(...validContextValues));
    } catch (error) {
      this.logger.error("Failed to evaluate condition", {
        condition,
        error: error.message,
      });
      return false;
    }
  }

  /**
   * Execute LOAD_QUOTE_COMPARISON step
   */
  private async executeQuoteComparisonStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    executionContext: Record<string, any>,
  ): Promise<{
    success: boolean;
    outputData: any;
    error?: any;
  }> {
    return await this.quoteComparisonHandler.execute(
      stepInstance,
      step,
      workFlowInPut,
      executionContext,
    );
  }
}
