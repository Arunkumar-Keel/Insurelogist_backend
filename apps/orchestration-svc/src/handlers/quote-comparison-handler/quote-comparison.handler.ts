import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";

@Injectable()
export class QuoteComparisonHandler {
  private readonly logger = new Logger(QuoteComparisonHandler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly fileUploadService: FileUploadService,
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
    const { workflowInstanceId, gSubProductIds: filterGSubProductIds } = params;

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

      const stepCode = si.step?.stepCode;
      if (
        !stepCode ||
        stepCode.includes("PRODUCT_SOURCING") ||
        stepCode.includes("SOURCING") ||
        stepCode.includes("TOKEN") ||
        stepCode.startsWith("PREP")
      ) {
        continue;
      }

      // If premium > 0, consider quote as SUCCESS even if warnings/errors exist
      const isQuoteFailure =
        (rawOutput.quoteStatus === "FAILURE" ||
          qResp.quoteStatus === "FAILURE") &&
        (!totalPremium || totalPremium <= 0);

      if (isQuoteFailure || totalPremium <= 0) {
        continue;
      }

      if (totalPremium > 0) {
        rawOutput.quoteStatus = "SUCCESS";
        if (rawOutput.quoteResponse) {
          rawOutput.quoteResponse.quoteStatus = "SUCCESS";
        }
      }
      const insurerId =
        qResp.gInsurerId ||
        qResp.insurerId ||
        rawOutput.gInsurerId ||
        rawOutput.insurerId;
      const insurerName =
        qResp.insurerName || rawOutput.insurerName || "Unknown Insurer";
      const gSubProductId = qResp.gSubProductId || rawOutput.gSubProductId;

      const gProductId = qResp.gProductId || rawOutput.gProductId;
      const planName =
        qResp.planName ||
        rawOutput.planName ||
        qResp.productName ||
        "Standard Plan";
      const sumInsured = qResp.sumInsured ?? rawOutput.sumInsured ?? 0;
      const tenure = qResp.policyTenure || rawOutput.policyTenure || "";
      const claimSettlementRatio = qResp.claimSettlementRatio || "";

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

    // Pre-fetch General Feature Masters for static product ID
    const generalFeatureMap = new Map<string, any>();
    const staticGProductId = "286e0c4f-47b5-41e6-a841-d780cf7c1edd";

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
        `Failed to fetch GeneralFeatureMaster for gProductId ${staticGProductId}`,
        err,
      );
    }

    const insurerCache = new Map<string, any>();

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

      // 1. Fetch variantId (check explicit variantId from ApiRegistry first, fallback to planName match)
      let matchedVariantId: string | null =
        qResp.variantId || rawOutput.variantId || null;

      if (!matchedVariantId && gSubProductId) {
        try {
          const variantsRes: any = await this.grpcValidator.execute(
            "motor_insurer",
            "ListInsurerSubProductVariants",
            { gInsurerId: insurerId, gSubProductId, limit: 100 },
          );
          const variants = variantsRes?.items || [];
          // Simple name match fallback
          const matched = variants.find(
            (v: any) =>
              v.variantName
                ?.toLowerCase()
                .includes(planName?.toLowerCase() || "") ||
              planName
                ?.toLowerCase()
                .includes(v.variantName?.toLowerCase() || ""),
          );
          if (matched) {
            matchedVariantId = matched.id;
          }
        } catch (err) {
          this.logger.error("Failed to fetch variants", err);
        }
      }

      // 2. Fetch Insurer Features (overrides)
      let features: any[] = [];
      try {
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
            isActive: true,
          },
        );
        features = res?.items || [];
      } catch (err) {
        this.logger.error("Failed to fetch insurer features", err);
      }

      // Filter applicable features for this variant
      const applicableFeatures = features.filter((f: any) => {
        if (!f.isApplicable) return false;
        if (!f.iPlanVariantId) return true; // Applies to all variants
        return f.iPlanVariantId === matchedVariantId;
      });
      console.log("generalFeatureMapgeneralFeatureMap", generalFeatureMap);

      // 3. Merge with GeneralFeatureMaster
      const featureList = applicableFeatures.map((f: any) => {
        const masterFeat = generalFeatureMap.get(f.gFeatureId) || {};
        console.log("masterFeatmasterFeat", masterFeat);

        const cat = masterFeat.category || {};

        return {
          featureId: f.gFeatureId || f.id,
          categoryName: cat?.categoryName || "General",
          featureText:
            f.featureText || masterFeat.featureName || "Unknown Feature",
          featureShortText:
            masterFeat.featureName || f.featureText || "Unknown Feature",
          featureCrispValue: f.featureCrispValue || f.featureText || "Covered",
          featureScore: f.scoreOverride || masterFeat.defaultScore || 0,
          featureOrder: f.orderOverride || masterFeat.defaultOrder || 0,
          isHighlight: f.isHighlight,
        };
      });

      let logoUrl = rawOutput.logoUrl || qResp.logoUrl || null;

      if (!logoUrl && insurerId) {
        try {
          const insurerData: any = await this.grpcValidator.execute(
            "masters",
            "GetInsurer",
            { id: insurerId },
          );

          if (insurerData?.logo) {
            logoUrl =
              this.fileUploadService.buildFileUrl(
                "UPLOAD_PATH_GENERAL_INSURER",
                insurerData.logo,
              ) ?? null;
          }
        } catch (err) {
          this.logger.error(
            `Failed to fetch insurer logo for ${insurerId}`,
            err,
          );
        }
      }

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
        logoUrl,
        planHighlights: featureList
          .filter((f: any) => f.isHighlight)
          .sort(
            (a: any, b: any) => (a.featureOrder || 0) - (b.featureOrder || 0),
          )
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
