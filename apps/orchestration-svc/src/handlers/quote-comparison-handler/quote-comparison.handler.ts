import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class QuoteComparisonHandler {
  private readonly logger = new Logger(QuoteComparisonHandler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  /**
   * Execute quote comparison step
   */
  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInPut: Record<string, any>,
    executionContext: Record<string, any>,
  ): Promise<any> {
    try {
      let inputObj = workFlowInPut || {};
      if (typeof inputObj === "string") {
        try {
          inputObj = JSON.parse(inputObj);
        } catch (e) {}
      }
      if (inputObj.workFlowInPut) {
        let nested = inputObj.workFlowInPut;
        if (typeof nested === "string") {
          try {
            nested = JSON.parse(nested);
          } catch (e) {}
        }
        inputObj = { ...inputObj, ...nested };
      }

      const targetWorkflowInstanceId =
        inputObj.workflowInstanceId || executionContext?.workflowInstanceId;

      let rawGSubProductIds =
        inputObj.gSubProductIds ||
        inputObj.subProductIds ||
        executionContext?.gSubProductIds ||
        executionContext?.subProductIds;

      if (typeof rawGSubProductIds === "string") {
        try {
          rawGSubProductIds = JSON.parse(rawGSubProductIds);
        } catch (e) {}
      }

      const gSubProductIds = Array.isArray(rawGSubProductIds)
        ? rawGSubProductIds
        : undefined;

      this.logger.log("Executing QuoteComparisonHandler", {
        stepInstanceId: workflowStepInstance?.id,
        workflowInstanceId: targetWorkflowInstanceId,
        gSubProductIds,
      });

      const comparisonResult = await this.getHealthQuoteComparison({
        workflowInstanceId: targetWorkflowInstanceId,
        gSubProductIds,
      });

      return {
        success: true,
        outputData: comparisonResult,
      };
    } catch (error) {
      this.logger.error("Health quote comparison handler failed", {
        stepCode: workflowStep?.stepCode,
        error: error.message,
        stack: error.stack,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: "HEALTH_QUOTE_COMPARISON_ERROR",
          message: error.message,
        },
      };
    }
  }

  /**
   * Compare health quotes across multiple insurers/plans
   */
  async getHealthQuoteComparison(params: {
    workflowInstanceId?: string;
    gSubProductIds?: string[];
    stepCodes?: string[];
  }) {
    const {
      workflowInstanceId,
      gSubProductIds: filterGSubProductIds,
    } = params;

    console.log("health quote comparison", {
      workflowInstanceId,
      gSubProductIds: filterGSubProductIds,
    });

    const stepWhere: any = {
      stepStatus: "completed",
      isDeleted: false,
      step: {
        stepType: { code: "API_CALL" },
      },
    };

    if (workflowInstanceId) {
      stepWhere.workflowInstanceId = workflowInstanceId;
    }

    const stepInstances = await this.prisma.workflowStepInstance.findMany({
      where: stepWhere,
      select: {
        id: true,
        workflowInstanceId: true,
        outputData: true,
        completedAt: true,
        step: {
          select: {
            stepCode: true,
            stepType: { select: { code: true } },
          },
        },
      },
      orderBy: { completedAt: "desc" },
    });

    const stepOutputs: any[] = [];
    for (const si of stepInstances) {
      if (!si.outputData) continue;
      const rawOutput: any =
        typeof si.outputData === "string"
          ? JSON.parse(si.outputData)
          : (si.outputData as any) || {};
      const qResp = rawOutput.quoteResponse || rawOutput;

      const totalPremium =
        qResp.premiumBreakdown?.totalPremium ??
        qResp.premium ??
        rawOutput.premium ??
        0;

      // If premium > 0, consider quote as SUCCESS even if warnings/errors exist
      const isQuoteFailure =
        (rawOutput.quoteStatus === "FAILURE" || qResp.quoteStatus === "FAILURE") &&
        (!totalPremium || totalPremium <= 0);

      if (isQuoteFailure) {
        continue;
      }

      if (totalPremium > 0) {
        rawOutput.quoteStatus = "SUCCESS";
        if (rawOutput.quoteResponse) {
          rawOutput.quoteResponse.quoteStatus = "SUCCESS";
        }
      }

      const stepCode = si.step?.stepCode;
      const insurerId = qResp.insurerId || rawOutput.insurerId;
      const insurerName =
        qResp.insurerName ||
        rawOutput.insurerName ||
        "Unknown Insurer";
      const gSubProductId =
        qResp.gSubProductId ||
        rawOutput.gSubProductId
        
      const gProductId = qResp.gProductId || rawOutput.gProductId;
      const planName =
        qResp.planName ||
        rawOutput.planName ||
        qResp.productName ||
        "Standard Plan";
      const sumInsured = qResp.sumInsured ?? rawOutput.sumInsured ?? 0;
      const tenure = qResp.policyTenure || rawOutput.policyTenure || "1 Year";
      const claimSettlementRatio = qResp.claimSettlementRatio || "98.5%";

      if (!insurerId || !stepCode) continue;

      stepOutputs.push({
        si,
        stepCode,
        insurerId,
        insurerName,
        gSubProductId,
        gProductId,
        planName,
        totalPremium,
        sumInsured,
        tenure,
        claimSettlementRatio,
        rawOutput,
        qResp,
      });
    }

    let targetSteps = stepOutputs;
    if (filterGSubProductIds && filterGSubProductIds.length > 0) {
      const subProdSet = new Set(filterGSubProductIds);
      targetSteps = stepOutputs.filter(
        (s) => s.gSubProductId && subProdSet.has(s.gSubProductId),
      );
      targetSteps.sort(
        (a, b) =>
          filterGSubProductIds.indexOf(a.gSubProductId) -
          filterGSubProductIds.indexOf(b.gSubProductId),
      );
    }

    const plans: any[] = [];
    const compareDetail: any[] = [];
    const categoryMap = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        featureMap: Map<string, any>;
      }
    >();

    for (const item of targetSteps) {
      const {
        stepCode,
        insurerId,
        insurerName,
        gSubProductId,
        gProductId,
        planName,
        totalPremium,
        sumInsured,
        tenure,
        claimSettlementRatio,
        rawOutput,
        qResp,
      } = item;

      const res: any = await this.grpcValidator.execute(
        "motor_insurer",
        "ListInsurerFeatures",
        {
          gInsurerId: insurerId,
          ...(gSubProductId ? { gSubProductId } : gProductId ? { gProductId } : {}),
          isCrmFeature: true,
          isActive: true,
        },
      );
      const features = res?.items || [];

      const featureList = features.map((f: any) => ({
        featureId: f.id,
        categoryName: f.categoryName || "Basic features",
        featureText: f.featureText,
        featureShortText:
          f.featureShortText || f.featureCrispValue || f.featureText,
        featureCrispValue:
          f.featureCrispValue || f.featureShortText || f.featureText,
        featureScore: f.featureScore,
        featureOrder: f.featureOrder,
        isHighlight: f.isHighlight,
      }));

      const planHeader = {
        stepCode,
        gInsurerId: insurerId,
        insurerName,
        gSubProductId: gSubProductId || gProductId || null,
        planName,
        sumInsured,
        totalPremium,
        tenure,
        claimSettlementRatio,
        logoUrl: rawOutput.logoUrl || qResp.logoUrl || null,
        planHighlights: featureList
          .filter((f: any) => f.isHighlight)
          .sort((a: any, b: any) => (a.featureOrder || 0) - (b.featureOrder || 0))
          .map((f: any) => f.featureCrispValue),
        premiumBreakdown: qResp.premiumBreakdown || null,
      };

      plans.push(planHeader);

      compareDetail.push({
        ...planHeader,
        features: featureList,
      });

      for (const f of featureList) {
        const catName = f.categoryName || "Basic features";
        const catId = catName.toLowerCase().replace(/[^a-z0-9]+/g, "_");

        if (!categoryMap.has(catId)) {
          categoryMap.set(catId, {
            categoryId: catId,
            categoryName: catName,
            featureMap: new Map<string, any>(),
          });
        }

        const catGroup = categoryMap.get(catId)!;
        const featKey = (f.featureShortText || f.featureText).trim();

        if (!catGroup.featureMap.has(featKey)) {
          catGroup.featureMap.set(featKey, {
            featureId: f.featureId,
            featureName: featKey,
            featureShortText: f.featureShortText,
            featureScore: f.featureScore,
            featureOrder: f.featureOrder,
            isHighlight: f.isHighlight,
            valuesByStepCode: {},
            valuesBySubProduct: {},
          });
        }

        const featItem = catGroup.featureMap.get(featKey)!;
        const val = f.featureCrispValue || f.featureText || "Covered";
        featItem.valuesByStepCode[stepCode] = val;
        if (gSubProductId) {
          featItem.valuesBySubProduct[gSubProductId] = val;
        }
      }
    }

    for (const catGroup of categoryMap.values()) {
      for (const featItem of catGroup.featureMap.values()) {
        for (const plan of plans) {
          if (!featItem.valuesByStepCode[plan.stepCode]) {
            featItem.valuesByStepCode[plan.stepCode] = "Not Applicable";
          }
          if (
            plan.gSubProductId &&
            !featItem.valuesBySubProduct[plan.gSubProductId]
          ) {
            featItem.valuesBySubProduct[plan.gSubProductId] = "Not Applicable";
          }
        }
      }
    }

    const categories = Array.from(categoryMap.values()).map((cat) => ({
      categoryId: cat.categoryId,
      categoryName: cat.categoryName,
      features: Array.from(cat.featureMap.values()).sort(
        (a, b) => (a.featureOrder ?? 0) - (b.featureOrder ?? 0),
      ),
    }));

    return {
      workflowInstanceId: workflowInstanceId || null,
      plans,
      categories,
      compareDetail,
    };
  }
}
