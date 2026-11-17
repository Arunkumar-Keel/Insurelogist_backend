import * as fs from 'fs';
import { Injectable, Logger } from "@nestjs/common";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { resolveBySourceType } from "../transform/utils/generation-type.resolver";
import { ValidationHandler } from "../validation-handler/validation.handler";
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";
import { PrismaService } from "../../prisma/prisma.service";
// @ts-ignore
import * as handlebars from "handlebars";

@Injectable()
export class PdfGeneratorHandler {
  private readonly logger = new Logger(PdfGeneratorHandler.name);

  constructor(
    private readonly grpc: DynamicGrpcValidationService,
    private readonly fileUploadService: FileUploadService,
    private readonly prisma: PrismaService,
  ) {}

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

      // Fetch the current workflow instance to get its iRegistryId (insurer)
      const currentWfInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowStepInstance.workflowInstanceId },
      });

      // Fetch context from MTOR_QUOTE_WF dynamically based on entityId
      if (workFlowInPut.entityId) {
        const quoteWfInstance = await this.prisma.workflowInstance.findFirst({
          where: {
            entityId: workFlowInPut.entityId,
            workflowDefinition: {
              code: 'MTOR_QUOTE_WF',
            },
            isDeleted: false,
          },
          orderBy: { createdAt: 'desc' },
        });

        console.log("\n\n=== DEBUG PDF GEN ===");
        console.log("currentWfInstance iRegistryId:", currentWfInstance?.iRegistryId);
        console.log("quoteWfInstance found?", !!quoteWfInstance);
        
        if (quoteWfInstance) {
          let quoteContext =
            typeof quoteWfInstance.contextData === "string"
              ? JSON.parse(quoteWfInstance.contextData)
              : quoteWfInstance.contextData || {};

          // Fetch all step instances to get their outputData
          const stepInstances = await this.prisma.workflowStepInstance.findMany({
            where: { workflowInstanceId: quoteWfInstance.id },
          });

          for (const step of stepInstances) {
            if (step.outputData) {
              const outData = typeof step.outputData === 'string' ? JSON.parse(step.outputData) : step.outputData;
              // Attach to quoteContext so the recursive search can find it
              quoteContext[`STEP_OUTPUT_${step.id}`] = outData;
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

      const template = handlebars.compile(config.templateHtml);
      
      let templateData = Object.keys(inputData || {}).length > 0 
        ? inputData 
        : combinedContext;

      // Smart un-nesting: if quote data is nested under a step code key in contextData, extract it
      if (templateData && !templateData.premium && !templateData.riskDetails) {
        const currentContext =
          typeof currentWfInstance?.contextData === 'string'
            ? JSON.parse(currentWfInstance.contextData)
            : currentWfInstance?.contextData || {};

        const requestedInsurerId =
          workFlowInPut.insurerId ||
          workFlowInPut.gInsurerId ||
          currentContext.insurerId ||
          currentContext.gInsurerId ||
          currentWfInstance?.iRegistryId;
        
        const findQuoteForInsurer = (obj: any): any => {
          if (!obj || typeof obj !== 'object') return null;
          
          if (obj.premium && obj.riskDetails) {
            // If it's a quote object, make sure it matches the requested insurer
            if (
              requestedInsurerId &&
              obj.insurerId !== requestedInsurerId &&
              obj.gInsurerId !== requestedInsurerId &&
              obj.iRegistryId !== requestedInsurerId &&
              obj.insuranceRegistryId !== requestedInsurerId
            ) {
              return null; 
            }
            return obj;
          }

          for (const key of Object.keys(obj)) {
            const result = findQuoteForInsurer(obj[key]);
            if (result) return result;
          }
          return null;
        };

        const foundQuote = findQuoteForInsurer(templateData);
        if (foundQuote) {
          templateData = { ...templateData, ...foundQuote };
          this.logger.log("Successfully extracted quote data for insurer " + requestedInsurerId);
        } else {
          this.logger.warn("Could not find matching quote data for insurer " + requestedInsurerId);
        }
      }

      // Subplan Resolution: If a specific subplan was requested (by planName, subplanName, planId, or planIndex),
      // locate it within templateData.subplans and overlay its details (premium, addons, coverages, discounts).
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

      const htmlContent = template(templateData || {});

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
        const defaultChromePaths = [
          'C:/Program Files/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
          'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
          '/usr/bin/google-chrome',
          '/usr/bin/chromium-browser',
        ];
        const foundPath = defaultChromePaths.find((p) => fs.existsSync(p));
        if (foundPath) {
          launchOptions.executablePath = foundPath;
        }
      }

      const browser = await puppeteer.launch(launchOptions);
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });
      const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
      await browser.close();

      let pdfUrl: string | null = null;
      if (this.fileUploadService && config.uploadDoc !== false) {
          try {
              const filename = `Quote_${workFlowInPut.entityId || Date.now()}.pdf`;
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
