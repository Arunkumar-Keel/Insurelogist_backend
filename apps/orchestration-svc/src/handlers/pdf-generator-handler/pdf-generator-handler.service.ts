import * as fs from 'fs';
import * as path from 'path';
import { Injectable, Logger } from "@nestjs/common";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { resolveBySourceType } from "../transform/utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";
import { PrismaService } from "../../prisma/prisma.service";
import { HealthPdfService } from "./health-pdf.service";
// @ts-ignore
import * as handlebars from "handlebars";

@Injectable()
export class PdfGeneratorHandler {
  private readonly logger = new Logger(PdfGeneratorHandler.name);

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly fileUploadService: FileUploadService,
    private readonly prisma: PrismaService,
    private readonly healthPdfService: HealthPdfService,
  ) { }

  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInPut: Record<string, any>,
  ): Promise<any> {
    const startTime = Date.now();
    try {
      this.logger.log(
        `Executing PDF_GENERATION for step: ${workflowStep.stepCode}`,
        { stepInstanceId: workflowStepInstance.id },
      );

      const config =
        typeof workflowStep.config === "string"
          ? JSON.parse(workflowStep.config)
          : workflowStep.config || {};

      let combinedContext = { ...workFlowInPut };

      // Fetch the current workflow instance to get its iRegistryId (insurer) and entityId
      const currentWfInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowStepInstance.workflowInstanceId },
        include: { workflowDefinition: true },
      });

      const currentContext =
        typeof currentWfInstance?.contextData === 'string'
          ? JSON.parse(currentWfInstance.contextData)
          : currentWfInstance?.contextData || {};

      const resolvedEntityId =
        workFlowInPut.entityId ||
        currentContext.entityId ||
        currentWfInstance?.entityId;

      const resolvedInstanceKey =
        workFlowInPut.instanceKey ||
        workFlowInPut.quoteId ||
        workFlowInPut.quoteNumber ||
        workFlowInPut.applicationNumber ||
        currentContext.instanceKey ||
        currentContext.quoteId ||
        currentContext.quoteNumber ||
        currentWfInstance?.instanceKey;

      // Clean separation: Health download uses HLTH_QUOTE_WF, Motor download uses MTOR_QUOTE_WF
      const currentCode = currentWfInstance?.workflowDefinition?.code || '';
      const isHealth = currentCode.includes('HLTH');
      const targetQuoteCode = isHealth ? 'HLTH_QUOTE_WF' : 'MTOR_QUOTE_WF';

      // Fetch context dynamically based on entityId and line of business
      let quoteWfInstance: any = null;
      let quoteStepInstances: any[] = [];
      if (resolvedEntityId || resolvedInstanceKey) {
        quoteWfInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            id: { not: currentWfInstance?.id },
            OR: [
              ...(resolvedEntityId ? [{ entityId: resolvedEntityId }] : []),
              ...(resolvedInstanceKey ? [{ instanceKey: resolvedInstanceKey }] : []),
            ],
            workflowDefinition: {
              code: targetQuoteCode,
            },
            isDeleted: false,
          },
          orderBy: { createdAt: 'desc' },
        });

        if (!quoteWfInstance) {
          quoteWfInstance = await this.prisma.workflowInstance.findFirst({
            where: {
              id: { not: currentWfInstance?.id },
              OR: [
                ...(resolvedEntityId ? [{ entityId: resolvedEntityId }] : []),
                ...(resolvedInstanceKey ? [{ instanceKey: resolvedInstanceKey }] : []),
              ],
              workflowDefinition: {
                code: {
                  not: currentCode,
                  contains: isHealth ? 'HLTH' : 'MTOR',
                },
              },
              isDeleted: false,
            },
            orderBy: { createdAt: 'desc' },
          });
        }

        console.log("\n\n=== DEBUG PDF GEN ===");
        console.log("currentWfInstance iRegistryId:", currentWfInstance?.iRegistryId);
        console.log("resolvedEntityId:", resolvedEntityId);
        console.log("quoteWfInstance found?", !!quoteWfInstance, "code:", quoteWfInstance?.workflowDefinition?.code);

        if (quoteWfInstance) {
          let quoteContext =
            typeof quoteWfInstance.contextData === "string"
              ? JSON.parse(quoteWfInstance.contextData)
              : quoteWfInstance.contextData || {};
          const quoteWfInput = quoteContext.workFlowInPut || quoteContext.input || {};
          quoteContext = { ...quoteWfInput, ...quoteContext };

          // Fetch all step instances to get their outputData
          quoteStepInstances = await this.prisma.workflowStepInstance.findMany({
            where: { workflowInstanceId: quoteWfInstance.id },
            include: { step: true },
          });

          for (const step of quoteStepInstances) {
            if (step.outputData) {
              const outData = typeof step.outputData === 'string' ? JSON.parse(step.outputData) : step.outputData;
              // Attach to quoteContext so the recursive search can find it
              quoteContext[`STEP_OUTPUT_${step.id}`] = outData;
              if (step.step?.stepCode) {
                quoteContext[step.step.stepCode] = outData;
              }
            }
          }

          combinedContext = { ...quoteContext, ...combinedContext };
        }
      }

      let mappedData: Record<string, any> = {};

      if (config.apiCategoryId && config.iRegistryId) {
        try {
          const mappingRes: any = await this.grpc.verify(
            "api_engine",
            "getFieldMap",
            {
              iRegistryId: config.iRegistryId,
              apiCategoryId: config.apiCategoryId,
            },
            "getFieldMapping",
            { returnData: true },
          );

          if (mappingRes?.items && Array.isArray(mappingRes.items)) {
            for (const field of mappingRes.items) {
              const fieldName = field.externalFieldPath;
              if (!fieldName) continue;

              let mappingCfg = field.mappingConfig;
              if (typeof mappingCfg === "string") {
                try {
                  mappingCfg = JSON.parse(mappingCfg);
                } catch (e) {
                  continue;
                }
              }
              if (!mappingCfg) continue;

              const val = await resolveBySourceType(
                undefined,
                mappingCfg,
                this.grpc,
                new ValidationHandler(),
                fieldName,
                combinedContext,
              );
              mappedData[fieldName] = val !== undefined && val !== null ? val : "";
            }
          }
        } catch (err) {
          this.logger.warn(`Failed direct field mapping: ${err.message}`);
        }
      }

      const inputData = config.inputKey ? mappedData[config.inputKey] : mappedData;

      if (!config.templateHtml) {
        throw new Error("Missing templateHtml in step config");
      }

      let templateHtml = config.templateHtml;
      if (isHealth && templateHtml) {
        templateHtml = this.healthPdfService.sanitizeHealthTemplate(templateHtml);
      }

      const template = handlebars.compile(templateHtml);

      let templateData = Object.keys(inputData || {}).length > 0
        ? inputData
        : combinedContext;

      const requestedInsurerId =
        workFlowInPut.insurerId ||
        workFlowInPut.gInsurerId ||
        currentContext.insurerId ||
        currentContext.gInsurerId;

      let resolvedGInsurerId: string | null = null;
      let resolvedInsurerCode: string | null = null;
      let resolvedInsurerName: string | null = null;

      let stepIRegistryId: string | null = null;
      if (workflowStep?.id) {
        try {
          const stepConfig = await this.prisma.insurerWorkflowConfig.findFirst({
            where: { workflowStepId: workflowStep.id, isDeleted: false },
          });
          if (stepConfig?.iRegistryId) {
            stepIRegistryId = stepConfig.iRegistryId;
          }
        } catch {
          // step config lookup fallback
        }
      }

      const regLookupId =
        workFlowInPut.iRegistryId ||
        currentWfInstance?.iRegistryId ||
        stepIRegistryId ||
        (requestedInsurerId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedInsurerId)
          ? requestedInsurerId
          : null);

      if (regLookupId && this.grpc) {
        try {
          const regRes: any = await this.grpc.verify(
            "api_engine",
            "GetInsurerRegistry",
            { id: regLookupId },
            "insurerRegistry",
            { returnData: true },
          );
          const actualReg = regRes?.insurer_registry || regRes?.insurerRegistry || regRes;
          if (actualReg?.gInsurerId) {
            resolvedGInsurerId = actualReg.gInsurerId;
          }
        } catch {
          // regLookupId may already be a gInsurerId
          resolvedGInsurerId = regLookupId;
        }
      }

      if (!resolvedGInsurerId && requestedInsurerId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedInsurerId)) {
        resolvedGInsurerId = requestedInsurerId;
      }

      if (resolvedGInsurerId && this.grpc) {
        try {
          const insRes: any = await this.grpc.verify(
            "masters",
            "GetInsurer",
            { id: resolvedGInsurerId },
            "insurer",
            { returnData: true },
          );
          const actualIns = insRes?.insurer || insRes;
          if (actualIns?.insurerCode) {
            resolvedInsurerCode = actualIns.insurerCode;
          }
          if (actualIns?.insurerName) {
            resolvedInsurerName = actualIns.insurerName;
          }
        } catch {
          // fallback
        }
      }

      const requestedQuoteId =
        workFlowInPut.quoteId ||
        workFlowInPut.quoteNumber ||
        currentContext.quoteId ||
        currentContext.quoteNumber;

      const requestedInstanceKey =
        workFlowInPut.instanceKey ||
        currentWfInstance?.instanceKey ||
        currentContext.instanceKey;

      const requestedPlanName =
        workFlowInPut.planName ||
        workFlowInPut.subplanName ||
        currentContext.planName ||
        currentContext.subplanName;

      const requestedVariantId =
        workFlowInPut.variantId ||
        currentContext.variantId;

      const targetInsurer = {
        insurerId: requestedInsurerId,
        gInsurerId: resolvedGInsurerId,
        insurerCode: resolvedInsurerCode,
        insurerName: resolvedInsurerName,
        planName: requestedPlanName,
        quoteId: requestedQuoteId,
        instanceKey: requestedInstanceKey,
        variantId: requestedVariantId,
      };

      // Smart un-nesting: if quote data is nested under a step code key in contextData, extract it
      const shouldUnnest = isHealth
        ? (!templateData || !templateData.totalPremium || !this.healthPdfService.isQuoteMatch(templateData, targetInsurer))
        : (templateData && (!templateData.premium || !templateData.riskDetails || !templateData.premium?.totalPremium));

      if (shouldUnnest) {
        const findQuoteForInsurer = (obj: any): any => {
          if (!obj || typeof obj !== 'object') return null;

          if (isHealth) {
            return this.healthPdfService.extractHealthQuote(obj, targetInsurer);
          } else {
            // Motor quote support: check for quote object with premium & vehicle/riskDetails
            if (obj.premium && (obj.riskDetails || obj.vehicleDetails)) {
              if (requestedInsurerId || resolvedGInsurerId) {
                const isMatch =
                  (requestedInsurerId && (
                    obj.insurerId === requestedInsurerId ||
                    obj.gInsurerId === requestedInsurerId ||
                    obj.iRegistryId === requestedInsurerId ||
                    obj.insuranceRegistryId === requestedInsurerId
                  )) ||
                  (resolvedGInsurerId && (
                    obj.insurerId === resolvedGInsurerId ||
                    obj.gInsurerId === resolvedGInsurerId ||
                    obj.iRegistryId === resolvedGInsurerId
                  ));
                if (isMatch) {
                  return obj;
                }
                // Do not return null here; continue traversal so other keys/steps can be searched
              } else {
                return obj;
              }
            }
          }

          for (const key of Object.keys(obj)) {
            const result = findQuoteForInsurer(obj[key]);
            if (result) return result;
          }
          return null;
        };

        let foundQuote: any = null;

        // Health: search quoteStepInstances directly first
        if (isHealth && quoteStepInstances && quoteStepInstances.length > 0) {
          for (const si of quoteStepInstances) {
            if (si.outputData) {
              const outData = typeof si.outputData === 'string' ? JSON.parse(si.outputData) : si.outputData;
              if (outData?.quoteResponse && this.healthPdfService.isQuoteMatch(outData.quoteResponse, targetInsurer)) {
                foundQuote = this.healthPdfService.formatHealthQuote(outData, outData.quoteResponse);
                break;
              }
            }
          }
        }

        if (!foundQuote) {
          foundQuote = findQuoteForInsurer(templateData) || findQuoteForInsurer(combinedContext);
        }

        // Fallback pass: ONLY if NO specific insurer criteria was specified at all
        const hasTargetCriteria =
          Boolean(targetInsurer.gInsurerId || targetInsurer.insurerCode || targetInsurer.insurerId || targetInsurer.insurerName || targetInsurer.quoteId || targetInsurer.instanceKey || targetInsurer.planName || targetInsurer.variantId);
        if (!foundQuote && isHealth && !hasTargetCriteria) {
          foundQuote =
            this.healthPdfService.extractHealthQuote(templateData) ||
            this.healthPdfService.extractHealthQuote(combinedContext);
        }

        // Motor fallback pass: if specific insurer match didn't find quote, pick any valid motor quote object
        if (!foundQuote && !isHealth) {
          const findAnyMotorQuote = (obj: any): any => {
            if (!obj || typeof obj !== 'object') return null;
            if (obj.premium && (obj.riskDetails || obj.vehicleDetails)) {
              return obj;
            }
            for (const key of Object.keys(obj)) {
              const res = findAnyMotorQuote(obj[key]);
              if (res) return res;
            }
            return null;
          };
          foundQuote = findAnyMotorQuote(templateData);
        }

        if (foundQuote) {
          if (!isHealth) {
            const rd = foundQuote.riskDetails || foundQuote.vehicleDetails || {};
            const makeName = rd.make?.name || rd.makeName || (typeof rd.make === 'string' ? rd.make : '') || foundQuote.make || templateData.make || '';
            const modelName = rd.model?.name || rd.modelName || (typeof rd.model === 'string' ? rd.model : '') || foundQuote.model || templateData.model || '';
            const variantName = rd.variant?.name || rd.variantName || (typeof rd.variant === 'string' ? rd.variant : '') || foundQuote.variant || templateData.variant || '';
            const fuelName = rd.fuel?.name || rd.fuelType || (typeof rd.fuel === 'string' ? rd.fuel : '') || foundQuote.fuelType || templateData.fuelType || '';

            const pd = foundQuote.policyDetails || {};
            const prem = foundQuote.premium || {};

            templateData = {
              ...templateData,
              ...foundQuote,
              insurerName: foundQuote.insurerName || templateData.insurerName || '',
              discounts: foundQuote.discounts || templateData.discounts || [],
              addons: foundQuote.addons || templateData.addons || [],
              riskDetails: {
                ...rd,
                make: { name: makeName },
                model: { name: modelName },
                variant: { name: variantName },
                fuel: { name: fuelName },
                rtoCode: rd.rtoCode || rd.registrationAuthority || foundQuote.rtoCode || templateData.rtoCode || (rd.registrationNo ? rd.registrationNo.substring(0, 4) : ''),
                registrationDate: rd.registrationDate || rd.regDate || foundQuote.registrationDate || templateData.registrationDate || '',
                registrationNo: rd.registrationNo || rd.reg_no || foundQuote.registrationNo || templateData.registrationNo || '',
                ownerType: rd.ownerType || foundQuote.ownerType || pd.businessType || templateData.ownerType || '',
              },
              policyDetails: {
                ...pd,
                selectedIdv: pd.selectedIdv ?? foundQuote.idv ?? foundQuote.IDV ?? templateData.idv ?? '',
                policyStartDate: pd.policyStartDate ?? foundQuote.policyStartDate ?? foundQuote.startDate ?? templateData.policyStartDate ?? '',
                ncbPercent: pd.ncbPercent ?? foundQuote.ncbPercent ?? foundQuote.ncbDiscount ?? foundQuote.D2C_NCB_PERCENTAGE ?? templateData.ncbPercent ?? '',
                businessType: pd.businessType ?? foundQuote.businessType ?? foundQuote.ownerType ?? rd.ownerType ?? templateData.businessType ?? 'Roll Over',
              },
              premium: {
                ...prem,
                basicODPremium: prem.basicODPremium ?? prem.basicOD ?? foundQuote.basicODPremium ?? '',
                basicTPPremium: prem.basicTPPremium ?? prem.tpPremium ?? prem.tp ?? foundQuote.tpPremium ?? '',
                ncbdiscount: prem.ncbdiscount ?? prem.ncbDiscount ?? foundQuote.ncbDiscount ?? '',
                addonPremium: prem.addonPremium ?? prem.addonsTotal ?? foundQuote.addonsTotal ?? '',
                gst: prem.gst ?? prem.tax ?? foundQuote.gst ?? '',
                netPremium: prem.netPremium ?? prem.totalPremium ?? foundQuote.netPremium ?? foundQuote.totalPremium ?? '',
                totalPremium: prem.totalPremium ?? prem.grossPremium ?? foundQuote.totalPremium ?? foundQuote.grossPremium ?? '',
              },
            };
          } else {
            templateData = {
              ...templateData,
              ...foundQuote,
              quoteResponse: foundQuote.quoteResponse || foundQuote,
            };
          }
          this.logger.log("Successfully extracted quote data for insurer " + (requestedInsurerId || resolvedGInsurerId || resolvedInsurerCode || ""));
        } else {
          this.logger.warn("Could not find matching quote data for insurer " + (requestedInsurerId || resolvedGInsurerId || resolvedInsurerCode || ""));
        }
      } else if (templateData?.quoteResponse) {
        if (isHealth && (!targetInsurer || this.healthPdfService.isQuoteMatch(templateData.quoteResponse, targetInsurer))) {
          templateData = {
            ...templateData,
            ...this.healthPdfService.formatHealthQuote(templateData, templateData.quoteResponse),
          };
        }
      }

      // Changes made for Liberty: overlay requested subplan details onto quote PDF templateData when subplans exist
      const currentCtx =
        typeof currentWfInstance?.contextData === "string"
          ? JSON.parse(currentWfInstance.contextData)
          : currentWfInstance?.contextData || {};

      const targetPlan =
        workFlowInPut?.planName ||
        workFlowInPut?.subplanName ||
        workFlowInPut?.planId ||
        workFlowInPut?.planIndex ||
        combinedContext?.planName ||
        combinedContext?.subplanName ||
        currentCtx?.planName ||
        currentCtx?.subplanName ||
        templateData?.planName ||
        templateData?.subplanName;

      if (targetPlan && Array.isArray(templateData?.subplans) && templateData.subplans.length > 0) {
        let matchedSubplan: any = null;
        if (typeof targetPlan === "number" || (!isNaN(Number(targetPlan)) && String(targetPlan).length < 3)) {
          matchedSubplan = templateData.subplans[Number(targetPlan)];
        }
        if (!matchedSubplan) {
          const targetLower = String(targetPlan).trim().toLowerCase();
          matchedSubplan = templateData.subplans.find((sp) => {
            if (!sp) return false;
            const spName = String(sp.planName || sp.name || "").trim().toLowerCase();
            const spId = String(sp.planId || sp.id || "").trim().toLowerCase();
            return spName === targetLower || spId === targetLower || spName.includes(targetLower);
          });
        }

        if (matchedSubplan) {
          this.logger.log(`Matched subplan "${matchedSubplan.planName || targetPlan}" for quote PDF generation`);
          templateData = {
            ...templateData,
            ...matchedSubplan,
            planName: matchedSubplan.planName || targetPlan,
            premium: matchedSubplan.premium || templateData.premium,
            addons: matchedSubplan.addons || templateData.addons,
            coverages: matchedSubplan.coverages || templateData.coverages,
            discounts: matchedSubplan.discounts || templateData.discounts,
          };
        }
      }

      // Delegate all Health-specific PDF data normalization to HealthPdfService
      if (isHealth) {
        templateData = await this.healthPdfService.prepareTemplateData({
          templateData,
          combinedContext,
          currentCtx,
          workFlowInPut,
          quoteWfInstance,
          targetInsurer,
        });
      }

      // Resolve logo as base64 data URI from local/dist uploads, or fallback to CALLBACK_BASE_URL
      let resolvedLogoUrl = '';
      try {
        const logoCandidates = [
          path.join(process.cwd(), 'uploads', 'logo.svg'),
          path.join(__dirname, '..', '..', '..', '..', '..', '..', 'uploads', 'logo.svg'),
          path.join(__dirname, '..', '..', '..', '..', '..', 'uploads', 'logo.svg'),
          path.join(__dirname, '..', '..', '..', '..', 'uploads', 'logo.svg'),
        ];
        const localLogoPath = logoCandidates.find((p) => fs.existsSync(p));
        if (localLogoPath) {
          const svgBase64 = fs.readFileSync(localLogoPath).toString('base64');
          resolvedLogoUrl = `data:image/svg+xml;base64,${svgBase64}`;
          this.logger.log(`Inlined logo from: ${localLogoPath}`);
        } else {
          const callbackBaseUrl = (process.env.CALLBACK_BASE_URL || '').replace(/\/+$/, '');
          if (callbackBaseUrl) {
            resolvedLogoUrl = `${callbackBaseUrl}/uploads/logo.svg`;
            this.logger.log(`Using CALLBACK_BASE_URL for logo: ${resolvedLogoUrl}`);
          } else {
            this.logger.warn(`logo.svg not found locally and CALLBACK_BASE_URL is unset; logo may not appear in PDF`);
          }
        }
      } catch (logoErr) {
        this.logger.warn(`Failed to resolve logo: ${logoErr.message}`);
      }

      const callbackBaseUrl = (process.env.CALLBACK_BASE_URL || '').replace(/\/+$/, '');
      const renderData = {
        ...(templateData || {}),
        callbackBaseUrl,
        logoUrl: templateData?.logoUrl || resolvedLogoUrl,
      };

      let htmlContent = template(renderData);

      // Also rewrite any hardcoded localhost/relative /uploads/logo.svg in legacy DB templates
      if (resolvedLogoUrl) {
        htmlContent = htmlContent.replace(/(?:https?:\/\/[^/"']*)?\/uploads\/logo\.svg/g, resolvedLogoUrl);
      }

      // Dynamically import ESM Puppeteer inside CJS
      const puppeteerModule = await eval('import("puppeteer")');
      const puppeteer = puppeteerModule.default || puppeteerModule;

      const launchOptions: any = {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      };

      if (process.env.PUPPETEER_EXECUTABLE_PATH) {
        launchOptions.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
      } else {
        // Fallback to local Chrome/Edge executable when PUPPETEER_EXECUTABLE_PATH is unset
        const defaultChromePaths = [
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
          'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
          'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
          '/usr/bin/google-chrome',
          '/usr/bin/chromium-browser',
          '/usr/bin/chromium',
        ];
        const foundPath = defaultChromePaths.find((p) => fs.existsSync(p));
        if (foundPath) {
          launchOptions.executablePath = foundPath;
        }
      }

      const browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
      await browser.close();

      let pdfUrl: string | null = null;
      if (this.fileUploadService && config.uploadDoc !== false) {
        try {
          const filename = `Quote_${resolvedEntityId || workFlowInPut.entityId || Date.now()}.pdf`;
          const uploadResult = await this.fileUploadService.uploadBuffer(
            Buffer.from(pdfBuffer),
            filename,
            "application/pdf",
            "UPLOAD_INS_LEADS_POL_DOC",
            false,
            true
          );
          pdfUrl = uploadResult?.url || null;
        } catch (uploadError) {
          this.logger.error(`Document upload failed (e.g. S3 Access Denied), but PDF was generated successfully in memory. Error: ${uploadError.message}`);
        }
      }

      this.logger.log("PDF generated successfully", {
        stepCode: workflowStep.stepCode,
        duration: Date.now() - startTime,
      });

      return {
        success: true,
        outputData: {
          pdfUrl: pdfUrl,
          base64: Buffer.from(pdfBuffer).toString("base64"),
        },
      };
    } catch (error) {
      this.logger.error("PDF generation failed", {
        stepCode: workflowStep.stepCode,
        error: error.message,
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: "PDF_GENERATION_ERROR",
          message: error.message,
        },
      };
    }
  }
}

